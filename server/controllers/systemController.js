const fs = require('fs');
const packageInfo = require('../package.json');

function createSystemController({ getDatabase, isDatabaseReady, aiUrl }) {
  return {
    health: async (req, res) => {
      let database = 'down';
      try {
        const db = getDatabase();
        if (db) { await db.query('SELECT 1'); database = 'up'; }
      } catch (error) {
        return res.status(503).json({ code: 503, status: 'degraded', error: 'DB_UNAVAILABLE', message: '数据库连接不可用', checks: { database: 'down' } });
      }
      if (database !== 'up') return res.status(503).json({ code: 503, status: 'degraded', error: 'DB_UNAVAILABLE', message: '数据库连接不可用', checks: { database, ai: aiUrl ? 'configured' : 'not_configured' } });
      return res.json({ code: 200, status: 'ok', checks: { database, ai: aiUrl ? 'configured' : 'not_configured' }, uptime: process.uptime() });
    },
    ready: async (req, res) => {
      try {
        if (isDatabaseReady && !isDatabaseReady()) throw Object.assign(new Error('database initialization is incomplete'), { code: 'DB_UNAVAILABLE' });
        const db = getDatabase();
        if (!db) throw Object.assign(new Error('database is not initialized'), { code: 'DB_UNAVAILABLE' });
        await db.query('SELECT 1');
        return res.json({ code: 200, ready: true });
      } catch (error) {
        return res.status(503).json({ code: 503, ready: false, error: 'DB_UNAVAILABLE', message: '服务尚未准备就绪' });
      }
    },
    version: (req, res) => res.json({ code: 200, version: process.env.APP_VERSION || packageInfo.version, node: process.version })
  };
}

module.exports = { createSystemController };

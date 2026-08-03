function databaseReady(getDatabase) {
  return (req, res, next) => {
    const path = req.originalUrl.split('?')[0];
    if (!path.startsWith('/api/') || ['/api/health', '/api/ready', '/api/version'].includes(path)) return next();
    if (getDatabase()) return next();
    return res.status(503).json({ code: 503, error: 'DB_UNAVAILABLE', message: '数据库连接不可用，请稍后重试' });
  };
}

module.exports = databaseReady;

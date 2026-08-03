const express = require('express');
const cors = require('cors');
const http = require('http');
const fs = require('fs');
const path = require('path');

const { env, assertSecurityConfiguration } = require('./config/env');
const database = require('./services/databaseService');
const syncScheduler = require('./services/dbSync/scheduler');
const { attachUser, enforceProtectedRoutes } = require('./middleware/auth');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const paginationMiddleware = require('./middleware/pagination');
const databaseReady = require('./middleware/databaseReady');
const { createSystemRoutes } = require('./routes/system');
const uploadRoutes = require('./routes/upload');
const orderRoutes = require('./routes/orders');
const marketplaceRoutes = require('./routes/marketplace');
const aiRoutes = require('./routes/ai');
const aiRecognizeRoutes = require('./routes/ai-recognize');
const adminRoutes = require('./routes/admin');
const notificationsRoutes = require('./routes/notifications');
const voiceRoutes = require('./routes/voice');

const app = express();
let server;

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger);
app.use(express.static(path.join(__dirname, '..', 'official-site')));
app.use('/uploads', express.static(env.uploadDir));
app.get('/uploads/:filename', (req, res, next) => {
  const { filename } = req.params;
  if (path.basename(filename) !== filename) return next();

  const thumbnailPath = path.join(env.uploadDir, filename);
  if (fs.existsSync(thumbnailPath)) return res.sendFile(thumbnailPath);

  if (/-thumb\.webp$/i.test(filename)) {
    const detailPath = path.join(env.uploadDir, filename.replace(/-thumb\.webp$/i, '.webp'));
    if (fs.existsSync(detailPath)) return res.sendFile(detailPath);
  }

  if (/\.(jpe?g|png|webp|gif)$/i.test(filename)) {
    const fallbackPath = path.join(__dirname, 'assets', 'missing-image.svg');
    if (fs.existsSync(fallbackPath)) {
      res.set('Cache-Control', 'public, max-age=300');
      return res.sendFile(fallbackPath);
    }
  }
  return next();
});

// 统一认证上下文和受保护接口入口；下游兼容路由通过 req.user 复用同一身份。
app.use('/api', paginationMiddleware, attachUser, enforceProtectedRoutes);

// 系统探针不依赖数据库；其余 API 在数据库就绪后统一进入业务路由。
app.use('/api', createSystemRoutes({ getDatabase: database.getPool, isDatabaseReady: database.isReady, aiUrl: process.env.DEEPSEEK_API_KEY }));
app.use(databaseReady(database.isReady));
app.use('/api', marketplaceRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/ai', aiRecognizeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/voice', voiceRoutes);

app.use(errorHandler);

async function start() {
  assertSecurityConfiguration();
  fs.mkdirSync(path.resolve(env.uploadDir), { recursive: true });
  try {
    const pool = await database.initializeDatabase();
    aiRoutes.setDb(pool);
    syncScheduler.start().catch(error => console.error(JSON.stringify({ event: 'sync_start_error', message: error.message })));
  } catch (error) {
    console.error(JSON.stringify({ event: 'database_startup_error', code: error.code, message: error.message }));
  }
  server = http.createServer(app);
  await new Promise(resolve => server.listen(env.port, '0.0.0.0', resolve));
  console.info(JSON.stringify({ event: 'server_started', port: env.port, host: env.host, uploadDir: env.uploadDir, databaseReady: database.isReady() }));
  return server;
}

async function shutdown(signal) {
  console.info(JSON.stringify({ event: 'server_shutdown', signal }));
  if (!server) return;
  await new Promise(resolve => server.close(resolve));
  await database.getPool().end().catch(() => {});
}

if (require.main === module) {
  start().catch(error => {
    console.error(JSON.stringify({ event: 'startup_error', message: error.message, stack: error.stack }));
    process.exitCode = 1;
  });
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

module.exports = { app, start, shutdown };

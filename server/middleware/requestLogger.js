const crypto = require('crypto');

module.exports = function requestLogger(req, res, next) {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);
  const startedAt = Date.now();
  res.on('finish', () => {
    console.info(JSON.stringify({
      event: 'http_request', requestId, method: req.method, path: req.originalUrl,
      status: res.statusCode, durationMs: Date.now() - startedAt, userId: req.user?.id || null
    }));
  });
  next();
};

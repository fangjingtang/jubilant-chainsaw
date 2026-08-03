function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (['ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST', 'ETIMEDOUT', 'ECONNRESET', 'ER_CON_COUNT_ERROR'].includes(error.code)) {
    error.code = 'DB_UNAVAILABLE';
    error.statusCode = 503;
  }
  if (error.code === 'LIMIT_FILE_SIZE' || error.message === 'invalid mime') {
    error.code = 'UPLOAD_INVALID';
    error.statusCode = 400;
  }
  const status = error.statusCode || (error.code === 'DB_UNAVAILABLE' ? 503 : 500);
  const known = {
    DB_UNAVAILABLE: '数据库暂时不可用，请稍后重试',
    AI_SERVICE_UNAVAILABLE: 'AI 服务暂时不可用，请稍后重试',
    UPLOAD_INVALID: '上传失败：文件不是有效图片或不符合限制'
  };
  console.error(JSON.stringify({ event: 'request_error', requestId: req.requestId, error: error.code || error.message, stack: error.stack }));
  return res.status(status).json({
    code: status,
    error: error.code || 'INTERNAL_ERROR',
    message: known[error.code] || '服务器暂时无法处理请求'
  });
}

module.exports = errorHandler;

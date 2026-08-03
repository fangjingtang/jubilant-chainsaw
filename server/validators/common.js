function positiveInt(value, fallback = null) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function pagination(query = {}) {
  const page = Math.max(positiveInt(query.page, 1), 1);
  const pageSize = Math.min(Math.max(positiveInt(query.pageSize || query.limit, 20), 1), 50);
  return { page, pageSize, offset: (page - 1) * pageSize };
}

function requireFields(fields) {
  return (req, res, next) => {
    const missing = fields.filter(field => req.body?.[field] === undefined || req.body?.[field] === null || req.body[field] === '');
    if (missing.length) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: `缺少参数：${missing.join('、')}` });
    next();
  };
}

module.exports = { positiveInt, pagination, requireFields };

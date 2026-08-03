const { pagination } = require('../validators/common');

module.exports = function paginationMiddleware(req, res, next) {
  req.pagination = pagination(req.query);
  next();
};

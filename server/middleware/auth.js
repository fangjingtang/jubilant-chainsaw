const pool = require('../config/database');
const { env } = require('../config/env');
const { parseToken, roleForUser } = require('../services/authService');

const PUBLIC_PATHS = [
  /^\/health$/, /^\/ready$/, /^\/version$/,
  /^\/auth\/(login|register|password-reset)$/, /^\/auth\/password-reset\/question$/, /^\/goods\/(list|detail\/[^/]+)$/,
  /^\/ai\/(chat|status|search|recommend|price-analysis|optimize-description)$/,
  /^\/official-site\/content$/
];

function isPublicPath(pathname) {
  return PUBLIC_PATHS.some(pattern => pattern.test(pathname));
}

async function attachUser(req, res, next) {
  const raw = req.headers.authorization;
  if (!raw) return next();
  const parsed = parseToken(raw);
  if (!parsed) return res.status(401).json({ code: 401, error: 'AUTH_TOKEN_INVALID', message: '登录状态无效或已过期' });
  try {
    const [rows] = await pool.execute(
      'SELECT id, username, phone, campus, avatar, is_admin, status FROM users WHERE id = ? LIMIT 1',
      [parsed.userId]
    );
    const user = rows[0];
    if (!user || (user.status && user.status !== 'active')) {
      return res.status(401).json({ code: 401, error: 'AUTH_USER_INVALID', message: '用户不存在或已停用' });
    }
    req.user = { ...user, id: Number(user.id), role: roleForUser(user, env) };
    return next();
  } catch (error) {
    return next(Object.assign(error, { code: 'DB_UNAVAILABLE' }));
  }
}

function requireAuth(req, res, next) {
  if (req.user) return next();
  return res.status(401).json({ code: 401, error: 'AUTH_REQUIRED', message: '请先登录' });
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ code: 401, error: 'AUTH_REQUIRED', message: '请先登录' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ code: 403, error: 'FORBIDDEN', message: '无权限访问' });
    return next();
  };
}

function enforceProtectedRoutes(req, res, next) {
  const pathname = req.path;
  if (isPublicPath(pathname)) return next();
  const protectedRoute = /^\/(upload|voice|orders|favorites|notifications|admin)\b/.test(pathname) ||
    /^\/auth\/(profile)/.test(pathname) || /^\/goods\/(my|publish|edit|delete)/.test(pathname) ||
    /^\/v2\/products/.test(pathname) || /^\/ai\/recognize/.test(pathname);
  if (protectedRoute) return requireAuth(req, res, next);
  return next();
}

module.exports = { attachUser, enforceProtectedRoutes, requireAuth, requireRole };

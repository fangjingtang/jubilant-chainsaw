const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

function comparePassword(password, hash) {
  if (!hash || !String(hash).startsWith('$2')) return Promise.resolve(false);
  return bcrypt.compare(password, hash);
}

function signLegacyToken(userId, timestamp = Date.now(), secret = process.env.JWT_SECRET) {
  const payload = `${timestamp}:${userId}`;
  return crypto.createHmac('sha256', secret || '').update(payload).digest('base64url');
}

function issueToken(userId) {
  const timestamp = Date.now();
  return `token_${timestamp}_${signLegacyToken(userId, timestamp)}_${userId}`;
}

function parseToken(rawToken) {
  if (!rawToken) return null;
  const token = rawToken.replace(/^Bearer\s+/i, '').trim();
  const parts = token.split('_');
  if (parts.length !== 4 || parts[0] !== 'token') return null;
  const timestamp = Number(parts[1]);
  const userId = Number(parts[3]);
  if (!Number.isSafeInteger(timestamp) || !Number.isInteger(userId) || userId <= 0) return null;
  if (Date.now() - timestamp > TOKEN_TTL_MS || timestamp > Date.now() + 60_000) return null;
  const expected = signLegacyToken(userId, timestamp);
  const supplied = parts[2];
  if (expected.length !== supplied.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))) return null;
  return { userId, timestamp };
}

function roleForUser(user, envConfig = {}) {
  if (envConfig.superAdminIds?.includes(Number(user.id)) || envConfig.superAdminUsernames?.includes(user.username)) return 'super_admin';
  if (['user', 'admin', 'super_admin'].includes(user.role)) return user.role;
  return Number(user.is_admin) === 1 || user.isAdmin === true ? 'admin' : 'user';
}

module.exports = { hashPassword, comparePassword, issueToken, parseToken, roleForUser };

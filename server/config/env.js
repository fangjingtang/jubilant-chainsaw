const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number.parseInt(process.env.PORT, 10) || 3000,
  host: process.env.SERVER_HOST || 'localhost',
  version: process.env.APP_VERSION || '1.0.0',
  uploadDir: process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads'),
  jwtSecret: process.env.JWT_SECRET,
  superAdminIds: String(process.env.SUPER_ADMIN_IDS || '').split(',').map(value => Number.parseInt(value.trim(), 10)).filter(Number.isInteger),
  superAdminUsernames: String(process.env.SUPER_ADMIN_USERNAMES || '').split(',').map(value => value.trim()).filter(Boolean)
};

function assertSecurityConfiguration() {
  const missing = ['JWT_SECRET', 'DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME']
    .filter(name => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

module.exports = { env, assertSecurityConfiguration };

# AGENTS.md - 闲鱼校园 (Campus Second-hand Trading)

## Project Overview

WeChat Mini Program + Node.js backend for campus second-hand trading.

## Architecture

```
Root (WeChat Mini Program)
├── app.js / app.json / app.wxss    # Mini Program entry
├── pages/                          # 27 page directories
├── components/                     # Reusable UI components
├── utils/                          # API clients, cloud helpers, voice
├── server/                         # Node.js Express API (separate entry)
│   ├── app.js                      # Express server entry (port 3000)
│   ├── routes/                     # auth, admin, ai, notifications
│   ├── services/dbSync/            # Database sync scheduler
│   ├── config/database.js          # DB config
│   └── .env                        # Environment variables
└── docker-compose.yml              # MySQL + API server containers
```

## Key Commands

```bash
# Backend server
cd server && npm install
npm run dev        # Development with nodemon (auto-restart)
npm start          # Production

# Docker deployment
docker-compose up -d   # Starts MySQL (3306, 3307) + API (3000)

# WeChat Mini Program
# Use WeChat DevTools to open root directory
# No npm scripts - managed via IDE
```

## Critical Configuration

- **WeChat AppID**: `wxc00ac0bd87bbb2da` (project.config.json)
- **Cloud Environment**: `cloud1-d8gm9vw5dff9e9082` (app.js)
- **Server Port**: 3000 (docker-compose) / 3001 (code default)
- **Database**: MySQL 5.7 (`DB_HOST:DB_PORT`)
- **Database Name**: `DB_NAME`

## Environment Variables (server/.env)

```
DB_HOST
DB_USER
DB_PASSWORD
DB_NAME
DB_PORT
WEIXIN_DB_HOST
WEIXIN_DB_USER
WEIXIN_DB_PASSWORD
WEIXIN_DB_NAME
WEIXIN_DB_PORT
JWT_SECRET
DEEPSEEK_API_KEY
BAIDU_API_KEY
BAIDU_SECRET_KEY
XUNFEI_API_KEY
ZHIPU_4V_API_KEY
ZHIPU_4V_MODEL
DEFAULT_ADMIN_PASSWORD
DEFAULT_USER_PASSWORD
APP_VERSION
SUPER_ADMIN_IDS
SUPER_ADMIN_USERNAMES
PORT
SERVER_HOST
```

## Development Notes

- **No lint/test/typecheck commands** - this project has no automated testing or CI
- **Image uploads** go to `/home/shaoxia/sgtpdi-api/BackendAPI/wwwroot/uploads` (hardcoded path)
- **Images auto-converted to WebP** via sharp (quality 80, max 800px width)
- **Auth tokens** are simple `token_{timestamp}_{userId}` format (not JWT despite JWT_SECRET in .env)
- **Two product tables**: `products` (active) and `goods` (legacy, kept for compatibility)
- **Cloud + API dual mode**: Mini Program uses both wx.cloud and HTTP API calls

## Database Tables (auto-created on startup)

`users`, `products`, `goods`, `orders`, `favorites`, `messages`, `reviews`, `categories`, `notifications`, `reports`, `enhanced_products`, `enhanced_categories`, `enhanced_product_images`, `product_history`, `user_behavior`, `price_history`, `user_profile_history`

## API Endpoints

All prefixed with `/api/`:
- `/auth/login`, `/auth/register`, `/auth/profile`
- `/goods/list`, `/goods/detail/:id`, `/goods/publish`, `/goods/edit/:id`, `/goods/delete/:id`
- `/orders/create`, `/orders/list`, `/orders/detail/:id`, `/orders/cancel/:id`, `/orders/confirm/:id`
- `/upload`, `/upload/multiple`
- `/admin/*` - Admin routes
- `/ai/*` - AI search/recommendation

## Common Pitfalls

1. **Hardcoded upload path** - Server expects `/home/shaoxia/sgtpdi-api/BackendAPI/wwwroot/uploads` to exist
2. **No auth middleware** - Token validation is inline in each route (not centralized)
3. **Passwords stored in plaintext** - `bcryptjs` is installed but not used for password hashing
4. **Mixed database schemas** - `users` table has `password` as VARCHAR(255) but stores plain text
5. **Remote DB dependency** - Server connects to external MySQL; local docker-compose creates separate instances
6. **Category name mismatch** - Frontend sends codes (`electronics`), backend maps to Chinese names (`数码电子`)

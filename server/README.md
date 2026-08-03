# Campus Second-hand Trading API

Express API for the campus second-hand trading Mini Program.

## Runtime structure

```text
server/
├─ app.js                 HTTP entry point and route wiring
├─ config/                Environment and database configuration
├─ controllers/           Request-level business logic
├─ middleware/            Authentication, pagination, readiness, logging, errors
├─ migrations/            Numbered database migrations applied at startup
├─ routes/                API route modules
├─ services/              Authentication, database, order, upload, and sync services
├─ validators/            Shared request validation helpers
├─ database/              Bootstrap SQL and supporting SQL files
└─ package.json           Node.js dependencies and commands
```

Historical routes are kept under `archive/legacy-routes/`. Connection checks are under `scripts/diagnostics/`; neither directory is loaded by the application.

## Configuration

Create `server/.env` with the database settings and required secrets. The file is ignored by Git. Required database variables are:

```env
DB_HOST
DB_USER
DB_PASSWORD
DB_NAME
DB_PORT
JWT_SECRET
```

Optional AI, voice, role, upload, and server settings are documented in `AGENTS.md` and `config/env.js`.

## Commands

```bash
npm install
npm run migrate
npm run dev
npm start
```

The API listens on port `3000` by default. Health probes are available at `GET /api/health`, `GET /api/ready`, and `GET /api/version`.

## Database policy

The canonical schema is maintained by numbered files under `migrations/`. Add new schema changes as the next numbered migration. Do not use one-off SQL files under the repository `database/legacy/` directory for new deployments.

Legacy tables such as `goods`, `Products`, and `Users` are retained only for migration verification and compatibility. They must not be used by new application code.

# Campus Second-hand Trading

WeChat Mini Program and Node.js API for campus second-hand trading.

## Project layout

- `app.js`, `app.json`, `app.wxss`: Mini Program entry and global configuration.
- `pages/`: Active Mini Program pages. Unregistered historical pages are under `pages/archive/`.
- `components/`, `custom-tab-bar/`: Reusable Mini Program UI.
- `utils/`: API client, cloud database helpers, cache, and voice helpers.
- `server/`: Express API, database migrations, middleware, controllers, and services.
- `official-site/`: Static site served by the API.
- `wechat_cloud_data/`: Cloud database import data.
- `database/`: Database scripts; legacy one-off SQL files are under `database/legacy/`.
- `docs/`: Project, architecture, operations, and historical documentation.
- `tools/`: Maintenance utilities and legacy conversion scripts.

## Run the API

```bash
cd server
npm install
npm run dev
```

The API reads configuration from `server/.env` and listens on port `3000` by default. Apply numbered migrations with:

```bash
cd server
npm run migrate
```

## Run the Mini Program

Open the repository root in WeChat DevTools. The Mini Program uses the API client in `utils/api.js` and also contains optional WeChat Cloud helpers.

## Maintenance files

Historical notes, migration reports, backup instructions, and the original template README are in `docs/`. PDF and image utilities are in `tools/`. These files are not part of the runtime path.

## Important rules

- Do not commit `server/.env` or other secrets.
- New database changes belong in numbered files under `server/migrations/`.
- Do not use files under `database/legacy/` for new deployments.
- Do not treat `pages/archive/` or `server/archive/` as active application modules.

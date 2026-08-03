# Database change policy

All schema and data migrations must be numbered files under `server/migrations/`.
The application startup only creates connection pools and runs pending numbered migrations; it does not create tables, alter columns, seed data, or migrate legacy rows inline.

Migration filenames use the form `NNNN_description.sql` or `NNNN_description.js` and are applied in lexical numeric order. Each migration is recorded in `schema_migrations` and must be safe to retry when practical.

The canonical marketplace tables are:

`users`, `products`, `product_images`, `categories`, `orders`, `favorites`, `messages`, `reviews`

`goods`, `Products`, and `Users` are legacy read-only tables. Migration `0005_make_legacy_tables_read_only.js` adds database triggers when those exact legacy table names exist. They must not be used by application code or ad-hoc scripts. Data is copied from `goods` into `products` by migration `0002_migrate_goods_to_products.js`; no legacy table is dropped by this change.

Use the following command to apply migrations without starting the HTTP server:

```bash
cd server
npm run migrate
```

Do not run the old root-level SQL files or legacy migration scripts against the database. New database changes belong in a new numbered migration.

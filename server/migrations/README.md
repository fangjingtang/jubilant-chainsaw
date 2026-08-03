# Numbered migrations

The migration runner is `server/migrations/runner.js`.

Migration order:

1. `0001_create_core_schema.sql` creates the canonical marketplace schema.
2. `0002_migrate_goods_to_products.js` copies legacy `goods` rows into `products` with de-duplication.
3. `0003_normalize_relation_columns.js` renames legacy relation columns to canonical snake_case names.
4. `0004_backfill_product_images.js` normalizes comma-separated product images.
5. `0005_make_legacy_tables_read_only.js` blocks writes to exact legacy table names.
6. `0006_create_supporting_schema.sql` creates non-marketplace support tables used by existing endpoints.
7. `0007_seed_categories.sql` seeds the category catalog idempotently.
8. `0008_normalize_support_columns.js` aligns AI, report, and notification support columns.
9. `0009_add_marketplace_attributes.js` moves marketplace card attributes into canonical `products`.
10. `0010_add_user_roles.js` adds the `user`, `admin`, and `super_admin` role model.
11. `0011_migrate_case_legacy_tables.js` imports exact-case `Products`/`Users` tables when they coexist with canonical lowercase tables.

The migration runner never drops a table. Legacy tables remain available for verification and can be archived only in a later, explicitly approved migration after row counts and referential checks are complete.

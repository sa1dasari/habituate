-- The freeform Goals feature was removed from the app entirely 2026-11-12
-- (SKYLINE.md section 14 #3) — mobile UI, api/client.js methods, and the
-- backend goals package (entity/repo/service/controller/DTOs) are all gone
-- as of this same change. Only the table itself was still owed, since
-- ddl-auto=update never drops a removed table.
--
-- IF EXISTS so this is a safe no-op on a fresh database (CI, a new local
-- setup) where ddl-auto=update never created a goals table in the first
-- place, since the Goal entity class is gone.
DROP TABLE IF EXISTS goals;

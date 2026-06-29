-- Migration 0006 — users table + seed (Phase 5, auth enhancement).
-- v1 shipped open-access (PRD §6); this adds the first authentication layer.
-- 0001–0005 are committed/applied, so per the migration discipline in 0001's
-- header this is a NEW migration, not an edit to an existing one.
--
-- Auth model (chosen with the developer, 2026-06-29):
--   - A single SHARED ACCESS CODE (Worker secret ACCESS_CODE) gates the app.
--   - After entering the code the user PICKS which seeded identity they are.
--     There are no per-user passwords — the gate is the shared code, so this
--     table holds identity + role label only, not credentials.
--   - NO role separation: every signed-in identity reaches every screen and
--     every endpoint; `role` is a displayed label, not an authorization scope.
--     (PRD Risk 2's full role separation is deferred to a later pass.)
--
-- Roles mirror the three PRD §2 users: Jeff=Admin (ops), John=Inspector,
-- Kelly=Underwriter. CHECK pins the set so a typo can't seed a bad role. IDs
-- are stable hand-written slugs (not random) so the seed is idempotent and the
-- login picker can rely on them.

CREATE TABLE IF NOT EXISTS users (
  id   TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Admin', 'Inspector', 'Underwriter'))
);

INSERT OR IGNORE INTO users (id, name, role) VALUES
  ('user-jeff',  'Jeff',  'Admin'),
  ('user-john',  'John',  'Inspector'),
  ('user-kelly', 'Kelly', 'Underwriter');

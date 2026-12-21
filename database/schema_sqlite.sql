-- ArchLibrary database schema (SQLite). Five tables.

-- 1. users: one row per registered account
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL
);

-- 2. architects: one row per architect, builder or patron
CREATE TABLE IF NOT EXISTS architects (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL UNIQUE,
  lived        TEXT NOT NULL,
  origin       TEXT NOT NULL,
  role         TEXT NOT NULL,
  style        TEXT NOT NULL,
  summary_json TEXT NOT NULL,
  works_json   TEXT NOT NULL,
  sort_order   INTEGER NOT NULL DEFAULT 0
);

-- 3. buildings: one row per building
CREATE TABLE IF NOT EXISTS buildings (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  city            TEXT NOT NULL,
  country         TEXT NOT NULL,
  century         INTEGER NOT NULL,
  built           TEXT NOT NULL,
  style           TEXT NOT NULL,
  theory          TEXT NOT NULL,
  image           TEXT NOT NULL DEFAULT '',
  image_credit    TEXT NOT NULL DEFAULT '',
  summary         TEXT NOT NULL,
  about_json      TEXT NOT NULL,
  facts_json      TEXT NOT NULL,
  blueprints_json TEXT NOT NULL,
  sort_order      INTEGER NOT NULL DEFAULT 0
);

-- 4. building_architects: links buildings and architects (many to many)
CREATE TABLE IF NOT EXISTS building_architects (
  building_id  TEXT NOT NULL,
  architect_id TEXT NOT NULL,
  arch_order   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (building_id, architect_id),
  FOREIGN KEY (building_id)  REFERENCES buildings (id)  ON DELETE CASCADE,
  FOREIGN KEY (architect_id) REFERENCES architects (id) ON DELETE CASCADE
);

-- 5. saved_buildings: links users and the buildings they saved (many to many)
CREATE TABLE IF NOT EXISTS saved_buildings (
  user_id     INTEGER NOT NULL,
  building_id TEXT NOT NULL,
  saved_at    TEXT NOT NULL,
  PRIMARY KEY (user_id, building_id),
  FOREIGN KEY (user_id)     REFERENCES users (id)     ON DELETE CASCADE,
  FOREIGN KEY (building_id) REFERENCES buildings (id) ON DELETE CASCADE
)

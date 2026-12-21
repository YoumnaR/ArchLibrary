-- ArchLibrary database schema (MySQL / MariaDB). Five tables.
-- Create the database first:  CREATE DATABASE archlibrary CHARACTER SET utf8mb4

-- 1. users: one row per registered account
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(60)  NOT NULL,
  email         VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    DATETIME     NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. architects: one row per architect, builder or patron
CREATE TABLE IF NOT EXISTS architects (
  id           VARCHAR(60)  PRIMARY KEY,
  name         VARCHAR(120) NOT NULL UNIQUE,
  lived        VARCHAR(120) NOT NULL,
  origin       VARCHAR(160) NOT NULL,
  role         VARCHAR(160) NOT NULL,
  style        TEXT NOT NULL,
  summary_json TEXT NOT NULL,
  works_json   TEXT NOT NULL,
  sort_order   INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. buildings: one row per building
CREATE TABLE IF NOT EXISTS buildings (
  id              VARCHAR(60)  PRIMARY KEY,
  name            VARCHAR(120) NOT NULL,
  city            VARCHAR(80)  NOT NULL,
  country         VARCHAR(80)  NOT NULL,
  century         INT NOT NULL,
  built           VARCHAR(80)  NOT NULL,
  style           VARCHAR(80)  NOT NULL,
  theory          VARCHAR(120) NOT NULL,
  image           VARCHAR(200) NOT NULL DEFAULT '',
  image_credit    VARCHAR(300) NOT NULL DEFAULT '',
  summary         TEXT NOT NULL,
  about_json      TEXT NOT NULL,
  facts_json      TEXT NOT NULL,
  blueprints_json TEXT NOT NULL,
  sort_order      INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. building_architects: links buildings and architects (many to many)
CREATE TABLE IF NOT EXISTS building_architects (
  building_id  VARCHAR(60) NOT NULL,
  architect_id VARCHAR(60) NOT NULL,
  arch_order   INT NOT NULL DEFAULT 0,
  PRIMARY KEY (building_id, architect_id),
  FOREIGN KEY (building_id)  REFERENCES buildings (id)  ON DELETE CASCADE,
  FOREIGN KEY (architect_id) REFERENCES architects (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. saved_buildings: links users and the buildings they saved (many to many)
CREATE TABLE IF NOT EXISTS saved_buildings (
  user_id     INT NOT NULL,
  building_id VARCHAR(60) NOT NULL,
  saved_at    DATETIME NOT NULL,
  PRIMARY KEY (user_id, building_id),
  FOREIGN KEY (user_id)     REFERENCES users (id)     ON DELETE CASCADE,
  FOREIGN KEY (building_id) REFERENCES buildings (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4

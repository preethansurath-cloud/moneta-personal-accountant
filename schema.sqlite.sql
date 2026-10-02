PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS moneta_users (
  id TEXT PRIMARY KEY,
  phone_e164 TEXT NOT NULL UNIQUE,
  email TEXT,
  display_name TEXT,
  phone_verified_at TEXT,
  password_salt TEXT,
  password_hash TEXT,
  pin_salt TEXT,
  pin_hash TEXT,
  pin_failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (pin_failed_attempts >= 0),
  pin_locked_until TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS moneta_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES moneta_users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS moneta_sessions_user_idx ON moneta_sessions (user_id);
CREATE INDEX IF NOT EXISTS moneta_sessions_expiry_idx ON moneta_sessions (expires_at);

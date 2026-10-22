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

-- Trusted finance catalogue. Values are curated from official sources and are
-- deliberately kept separate from a member's private financial records.
CREATE TABLE IF NOT EXISTS source_registry (
  id TEXT PRIMARY KEY,
  authority TEXT NOT NULL,
  source_url TEXT NOT NULL UNIQUE,
  verification_status TEXT NOT NULL,
  last_verified_at TEXT,
  effective_from TEXT,
  notes TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS government_schemes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  scope TEXT NOT NULL,
  states_json TEXT NOT NULL DEFAULT '[]',
  category TEXT NOT NULL,
  short_benefit TEXT NOT NULL,
  eligibility_json TEXT NOT NULL DEFAULT '{}',
  deadline_text TEXT,
  apply_url TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES source_registry(id),
  verification_status TEXT NOT NULL,
  last_verified_at TEXT
);

CREATE TABLE IF NOT EXISTS insurance_products (
  id TEXT PRIMARY KEY,
  provider_name TEXT NOT NULL,
  product_name TEXT NOT NULL,
  category TEXT NOT NULL,
  coverage_summary TEXT NOT NULL,
  premium_text TEXT NOT NULL,
  exclusions_text TEXT NOT NULL,
  waiting_period_text TEXT NOT NULL,
  eligibility_text TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES source_registry(id),
  verification_status TEXT NOT NULL,
  last_verified_at TEXT
);

CREATE TABLE IF NOT EXISTS savings_products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  product_type TEXT NOT NULL,
  rate_text TEXT NOT NULL,
  effective_date_text TEXT NOT NULL,
  min_investment_text TEXT NOT NULL,
  lock_in_text TEXT NOT NULL,
  tax_text TEXT NOT NULL,
  risk_text TEXT NOT NULL,
  withdrawal_text TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES source_registry(id),
  verification_status TEXT NOT NULL,
  last_verified_at TEXT
);

CREATE TABLE IF NOT EXISTS credit_cards (
  id TEXT PRIMARY KEY,
  issuer TEXT NOT NULL,
  card_name TEXT NOT NULL,
  joining_fee_text TEXT NOT NULL,
  annual_fee_text TEXT NOT NULL,
  renewal_waiver_text TEXT NOT NULL,
  online_reward_rate REAL,
  offline_reward_rate REAL,
  monthly_cap_text TEXT NOT NULL,
  benefit_text TEXT NOT NULL,
  exclusions_text TEXT NOT NULL,
  income_requirement_text TEXT NOT NULL,
  apr_text TEXT NOT NULL,
  cash_advance_text TEXT NOT NULL,
  official_url TEXT NOT NULL,
  terms_url TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES source_registry(id),
  verification_status TEXT NOT NULL,
  last_verified_at TEXT
);

CREATE TABLE IF NOT EXISTS user_recommendations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  module TEXT NOT NULL,
  input_json TEXT NOT NULL,
  result_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS user_recommendations_user_idx ON user_recommendations (user_id, created_at);

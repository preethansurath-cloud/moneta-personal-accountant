CREATE TABLE IF NOT EXISTS moneta_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 text NOT NULL UNIQUE,
  email text UNIQUE,
  display_name text,
  phone_verified_at timestamptz,
  password_salt char(32),
  password_hash char(128),
  pin_salt char(32),
  pin_hash char(128),
  pin_failed_attempts integer NOT NULL DEFAULT 0 CHECK (pin_failed_attempts >= 0),
  pin_locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Keep existing Moneta accounts while allowing a user-selected security PIN.
ALTER TABLE moneta_users ALTER COLUMN phone_verified_at DROP NOT NULL;
ALTER TABLE moneta_users ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE moneta_users ADD COLUMN IF NOT EXISTS password_salt char(32);
ALTER TABLE moneta_users ADD COLUMN IF NOT EXISTS password_hash char(128);
ALTER TABLE moneta_users ADD COLUMN IF NOT EXISTS pin_salt char(32);
ALTER TABLE moneta_users ADD COLUMN IF NOT EXISTS pin_hash char(128);
ALTER TABLE moneta_users ADD COLUMN IF NOT EXISTS pin_failed_attempts integer NOT NULL DEFAULT 0;
ALTER TABLE moneta_users ADD COLUMN IF NOT EXISTS pin_locked_until timestamptz;

-- OTP challenges are one-time credentials and are obsolete after the PIN migration.
DROP TABLE IF EXISTS moneta_otp_challenges;


CREATE TABLE IF NOT EXISTS moneta_sessions (
  token_hash char(64) PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES moneta_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS moneta_sessions_user_idx ON moneta_sessions (user_id);
CREATE INDEX IF NOT EXISTS moneta_sessions_expiry_idx ON moneta_sessions (expires_at);

-- Official-source catalogue; mutable values retain their verification date.
CREATE TABLE IF NOT EXISTS source_registry (
  id text PRIMARY KEY,
  authority text NOT NULL,
  source_url text NOT NULL UNIQUE,
  verification_status text NOT NULL,
  last_verified_at timestamptz,
  effective_from text,
  notes text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS government_schemes (
  id text PRIMARY KEY,
  name text NOT NULL,
  scope text NOT NULL,
  states_json text NOT NULL DEFAULT '[]',
  category text NOT NULL,
  short_benefit text NOT NULL,
  eligibility_json text NOT NULL DEFAULT '{}',
  deadline_text text,
  apply_url text NOT NULL,
  source_id text NOT NULL REFERENCES source_registry(id),
  verification_status text NOT NULL,
  last_verified_at timestamptz
);

CREATE TABLE IF NOT EXISTS insurance_products (
  id text PRIMARY KEY, provider_name text NOT NULL, product_name text NOT NULL,
  category text NOT NULL, coverage_summary text NOT NULL, premium_text text NOT NULL,
  exclusions_text text NOT NULL, waiting_period_text text NOT NULL, eligibility_text text NOT NULL,
  source_url text NOT NULL, source_id text NOT NULL REFERENCES source_registry(id),
  verification_status text NOT NULL, last_verified_at timestamptz
);

CREATE TABLE IF NOT EXISTS savings_products (
  id text PRIMARY KEY, name text NOT NULL, provider text NOT NULL, product_type text NOT NULL,
  rate_text text NOT NULL, effective_date_text text NOT NULL, min_investment_text text NOT NULL,
  lock_in_text text NOT NULL, tax_text text NOT NULL, risk_text text NOT NULL,
  withdrawal_text text NOT NULL, source_url text NOT NULL,
  source_id text NOT NULL REFERENCES source_registry(id), verification_status text NOT NULL,
  last_verified_at timestamptz
);

CREATE TABLE IF NOT EXISTS credit_cards (
  id text PRIMARY KEY, issuer text NOT NULL, card_name text NOT NULL,
  joining_fee_text text NOT NULL, annual_fee_text text NOT NULL, renewal_waiver_text text NOT NULL,
  online_reward_rate double precision, offline_reward_rate double precision, monthly_cap_text text NOT NULL,
  benefit_text text NOT NULL, exclusions_text text NOT NULL, income_requirement_text text NOT NULL,
  apr_text text NOT NULL, cash_advance_text text NOT NULL, official_url text NOT NULL,
  terms_url text NOT NULL, source_id text NOT NULL REFERENCES source_registry(id),
  verification_status text NOT NULL, last_verified_at timestamptz
);

CREATE TABLE IF NOT EXISTS user_recommendations (
  id text PRIMARY KEY, user_id text NOT NULL, module text NOT NULL,
  input_json text NOT NULL, result_json text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS user_recommendations_user_idx ON user_recommendations (user_id, created_at);

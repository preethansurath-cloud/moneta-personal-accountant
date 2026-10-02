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

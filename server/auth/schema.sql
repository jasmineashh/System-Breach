CREATE TABLE IF NOT EXISTS sb_users (
  id uuid PRIMARY KEY,
  username varchar(20) NOT NULL,
  username_key varchar(20) UNIQUE NOT NULL,
  email varchar(254) NOT NULL,
  password_hash text NOT NULL,
  color varchar(12) NOT NULL DEFAULT 'cyan' CHECK (color IN ('cyan','red','blue','green','yellow','pink','purple','orange')),
  hat varchar(16) NOT NULL DEFAULT 'none' CHECK (hat IN ('none','captain','cowboy','crown','party','antenna','flower','beanie','horns')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sb_users_email_unique UNIQUE (email),
  CONSTRAINT sb_users_username_format CHECK (username ~ '^[A-Za-z0-9_]{3,20}$' AND username_key = lower(username)),
  CONSTRAINT sb_users_email_lower CHECK (email = lower(email))
);
CREATE TABLE IF NOT EXISTS sb_sessions (
  token_hash char(64) PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES sb_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sb_sessions_user_idx ON sb_sessions(user_id);
CREATE INDEX IF NOT EXISTS sb_sessions_expiry_idx ON sb_sessions(expires_at);

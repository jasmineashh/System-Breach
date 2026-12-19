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

-- Phase 4.1.9: completed outcomes only. Live room state remains in memory.
CREATE TABLE IF NOT EXISTS sb_matches (
  id uuid PRIMARY KEY,
  started_at timestamptz NOT NULL,
  finished_at timestamptz NOT NULL CHECK (finished_at >= started_at),
  winner varchar(12) NOT NULL CHECK (winner IN ('engineers','rogue')),
  reason text NOT NULL CHECK (length(reason) <= 200),
  player_count integer NOT NULL CHECK (player_count BETWEEN 4 AND 8)
);
CREATE TABLE IF NOT EXISTS sb_match_players (
  match_id uuid NOT NULL REFERENCES sb_matches(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES sb_users(id) ON DELETE CASCADE,
  role varchar(12) NOT NULL CHECK (role IN ('engineer','rogue')),
  won boolean NOT NULL,
  missions_completed integer NOT NULL CHECK (missions_completed BETWEEN 0 AND 5),
  PRIMARY KEY(match_id,user_id)
);
CREATE INDEX IF NOT EXISTS sb_match_players_user_idx ON sb_match_players(user_id,match_id);
CREATE INDEX IF NOT EXISTS sb_matches_finished_idx ON sb_matches(finished_at DESC);

-- Durable outbox: a failed S3 upload never changes match results.
CREATE TABLE IF NOT EXISTS sb_match_archive_outbox (
  match_id uuid PRIMARY KEY REFERENCES sb_matches(id) ON DELETE CASCADE,
  payload jsonb NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
CREATE INDEX IF NOT EXISTS sb_archive_pending_idx ON sb_match_archive_outbox(next_attempt_at) WHERE sent_at IS NULL;

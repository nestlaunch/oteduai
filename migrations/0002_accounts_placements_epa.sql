PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS "user" (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  emailVerified INTEGER NOT NULL,
  image TEXT,
  createdAt DATE NOT NULL,
  updatedAt DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS "session" (
  id TEXT PRIMARY KEY NOT NULL,
  expiresAt DATE NOT NULL,
  token TEXT NOT NULL UNIQUE,
  createdAt DATE NOT NULL,
  updatedAt DATE NOT NULL,
  ipAddress TEXT,
  userAgent TEXT,
  userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS session_userId_idx ON "session"(userId);

CREATE TABLE IF NOT EXISTS "account" (
  id TEXT PRIMARY KEY NOT NULL,
  accountId TEXT NOT NULL,
  providerId TEXT NOT NULL,
  userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  accessToken TEXT,
  refreshToken TEXT,
  idToken TEXT,
  accessTokenExpiresAt DATE,
  refreshTokenExpiresAt DATE,
  scope TEXT,
  password TEXT,
  createdAt DATE NOT NULL,
  updatedAt DATE NOT NULL
);
CREATE INDEX IF NOT EXISTS account_userId_idx ON "account"(userId);

CREATE TABLE IF NOT EXISTS "verification" (
  id TEXT PRIMARY KEY NOT NULL,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  expiresAt DATE NOT NULL,
  createdAt DATE NOT NULL,
  updatedAt DATE NOT NULL
);
CREATE INDEX IF NOT EXISTS verification_identifier_idx ON "verification"(identifier);

CREATE TABLE IF NOT EXISTS app_profiles (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('student', 'clinical-educator')),
  team TEXT NOT NULL,
  cpe_block TEXT,
  companion_personality TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS placement_invites (
  id TEXT PRIMARY KEY NOT NULL,
  educator_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  team TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_placement_invites_educator ON placement_invites(educator_id, created_at);

CREATE TABLE IF NOT EXISTS placements (
  id TEXT PRIMARY KEY NOT NULL,
  invite_id TEXT NOT NULL UNIQUE REFERENCES placement_invites(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  educator_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  team TEXT NOT NULL,
  cpe_block TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'revoked')),
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_placement_per_student ON placements(student_id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_placements_educator ON placements(educator_id, status, updated_at);

CREATE TABLE IF NOT EXISTS epa_encounters (
  id TEXT PRIMARY KEY NOT NULL,
  client_record_id TEXT NOT NULL,
  placement_id TEXT NOT NULL REFERENCES placements(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  code TEXT NOT NULL,
  occurred_on TEXT NOT NULL,
  case_category TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'reviewed')),
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(student_id, client_record_id)
);
CREATE INDEX IF NOT EXISTS idx_epa_encounters_placement ON epa_encounters(placement_id, submitted_at);

CREATE TABLE IF NOT EXISTS epa_reviews (
  encounter_id TEXT NOT NULL REFERENCES epa_encounters(id) ON DELETE CASCADE,
  epa_id TEXT NOT NULL,
  student_level TEXT,
  student_feedback TEXT NOT NULL DEFAULT '',
  student_updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ce_level TEXT,
  ce_feedback TEXT NOT NULL DEFAULT '',
  ce_author_id TEXT REFERENCES "user"(id) ON DELETE RESTRICT,
  ce_updated_at TEXT,
  PRIMARY KEY (encounter_id, epa_id)
);

CREATE TABLE IF NOT EXISTS workspace_audit_events (
  id TEXT PRIMARY KEY NOT NULL,
  actor_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  placement_id TEXT REFERENCES placements(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_workspace_audit_placement ON workspace_audit_events(placement_id, created_at);

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS orientation_submissions (
  id TEXT PRIMARY KEY NOT NULL,
  placement_id TEXT NOT NULL REFERENCES placements(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  content_json TEXT NOT NULL,
  sent_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(placement_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_orientation_submissions_placement
  ON orientation_submissions(placement_id, updated_at);

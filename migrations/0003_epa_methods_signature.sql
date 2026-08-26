ALTER TABLE epa_reviews ADD COLUMN assessment_methods TEXT NOT NULL DEFAULT '[]';

ALTER TABLE epa_encounters ADD COLUMN ce_signature_data TEXT;
ALTER TABLE epa_encounters ADD COLUMN ce_signed_by TEXT REFERENCES "user"(id) ON DELETE RESTRICT;
ALTER TABLE epa_encounters ADD COLUMN ce_signed_at TEXT;


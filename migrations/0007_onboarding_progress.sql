ALTER TABLE app_profiles ADD COLUMN onboarding_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE app_profiles ADD COLUMN onboarding_completed_at TEXT;

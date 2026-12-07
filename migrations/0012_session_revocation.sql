-- 0012: session revocation — token_version is embedded in each JWT and compared
-- server-side on every request. Logout (or blocking an account) bumps the version,
-- instantly invalidating that user's outstanding sessions.
ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;

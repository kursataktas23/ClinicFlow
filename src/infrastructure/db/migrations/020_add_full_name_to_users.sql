-- Migration: Add full_name to users table
ALTER TABLE users ADD COLUMN full_name VARCHAR(255);

-- Backfill full_name using email prefix for existing users
UPDATE users SET full_name = INITCAP(SPLIT_PART(email, '@', 1)) WHERE full_name IS NULL;

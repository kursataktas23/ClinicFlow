-- Add unique index to doctor_ratings to support CONCURRENTLY refreshes
CREATE UNIQUE INDEX IF NOT EXISTS idx_doctor_ratings_doctor_id ON doctor_ratings (doctor_id);

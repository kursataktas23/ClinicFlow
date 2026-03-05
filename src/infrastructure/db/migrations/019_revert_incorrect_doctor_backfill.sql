-- Migration: Revert incorrect doctor linkage
-- Description: Sets doctor_id to NULL to ensure a clean slate for doctors.
-- Historical data should not have been automatically assigned.

-- 1. Unlink patients
UPDATE patients SET doctor_id = NULL;

-- 2. Unlink feedbacks
UPDATE feedbacks SET doctor_id = NULL;

-- 3. Refresh the ratings view
REFRESH MATERIALIZED VIEW doctor_ratings;

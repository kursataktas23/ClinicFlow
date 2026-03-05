-- Migration: Backfill doctor linkage
-- Description: Assigns doctor_id to patients and feedbacks in clinics where there is exactly one doctor.

-- 1. Backfill patients
UPDATE patients p
SET doctor_id = (
    SELECT u.id 
    FROM users u 
    WHERE u.clinic_id = p.clinic_id 
      AND u.role = 'doctor'
)
WHERE p.doctor_id IS NULL
  AND (SELECT COUNT(*) FROM users u2 WHERE u2.clinic_id = p.clinic_id AND u2.role = 'doctor') = 1;

-- 2. Backfill feedbacks
UPDATE feedbacks f
SET doctor_id = (
    SELECT u.id 
    FROM users u 
    JOIN surveys s ON u.clinic_id = s.clinic_id
    WHERE s.id = f.survey_id 
      AND u.role = 'doctor'
)
WHERE f.doctor_id IS NULL
  AND (
    SELECT COUNT(*) 
    FROM users u3 
    JOIN surveys s2 ON u3.clinic_id = s2.clinic_id
    WHERE s2.id = f.survey_id 
      AND u3.role = 'doctor'
  ) = 1;

-- 3. Refresh the ratings view
REFRESH MATERIALIZED VIEW doctor_ratings;

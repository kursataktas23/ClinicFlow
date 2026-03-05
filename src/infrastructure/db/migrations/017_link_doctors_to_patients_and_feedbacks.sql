-- Migration: Link doctors to patients and feedbacks
-- Description: Adds doctor_id to patients and feedbacks tables, and updates the doctor_ratings view.

-- 1. Add doctor_id to patients
ALTER TABLE patients ADD COLUMN doctor_id UUID REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX idx_patients_doctor_id ON patients(doctor_id);

-- 2. Add doctor_id to feedbacks
ALTER TABLE feedbacks ADD COLUMN doctor_id UUID REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX idx_feedbacks_doctor_id ON feedbacks(doctor_id);

-- 3. Update doctor_ratings materialized view
DROP MATERIALIZED VIEW IF EXISTS doctor_ratings;

CREATE MATERIALIZED VIEW doctor_ratings AS
SELECT
    u.id AS doctor_id,
    AVG(f.rating) AS average_rating,
    COUNT(f.id) AS total_feedback
FROM users u
LEFT JOIN feedbacks f ON f.doctor_id = u.id
WHERE u.role = 'doctor'
GROUP BY u.id;

CREATE UNIQUE INDEX idx_doctor_ratings_doctor_id ON doctor_ratings(doctor_id);

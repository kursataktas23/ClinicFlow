CREATE MATERIALIZED VIEW IF NOT EXISTS doctor_ratings AS
SELECT
    u.id AS doctor_id,
    AVG(f.rating) AS average_rating,
    COUNT(f.id) AS total_feedback
FROM users u
JOIN surveys s ON s.clinic_id = u.clinic_id
JOIN feedbacks f ON f.survey_id = s.id
WHERE u.role = 'doctor'
GROUP BY u.id;

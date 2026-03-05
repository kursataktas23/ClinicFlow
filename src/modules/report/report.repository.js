import { query } from '../../infrastructure/db/connection.js';

/**
 * Get overall stats for a doctor within a clinic.
 */
export const getDoctorOverallStats = async (clinicId, doctorId) => {
  const { rows } = await query(
    `SELECT
       AVG(f.rating) AS average_rating,
       COUNT(f.id)::int AS total_feedback
     FROM feedbacks f
     JOIN surveys s ON f.survey_id = s.id
     WHERE s.clinic_id = $1
       AND f.doctor_id = $2`,
    [clinicId, doctorId],
  );
  return rows[0];
};

/**
 * Get 30-day trend for a doctor.
 */
export const getDoctorTrend30Days = async (clinicId, doctorId) => {
  const { rows } = await query(
    `SELECT
       AVG(f.rating) AS average_rating,
       COUNT(f.id)::int AS feedback_count
     FROM feedbacks f
     JOIN surveys s ON f.survey_id = s.id
     WHERE s.clinic_id = $1
       AND f.doctor_id = $2
       AND f.created_at >= NOW() - INTERVAL '30 days'`,
    [clinicId, doctorId],
  );
  return rows[0];
};

/**
 * Get rating distribution for a clinic.
 */
export const getRatingDistribution = async (clinicId, doctorId) => {
  const { rows } = await query(
    `SELECT f.rating, COUNT(f.id)::int AS count
     FROM feedbacks f
     JOIN surveys s ON f.survey_id = s.id
     WHERE s.clinic_id = $1
       AND f.doctor_id = $2
     GROUP BY f.rating
     ORDER BY f.rating`,
    [clinicId, doctorId],
  );

  // Fill missing ratings with 0
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const row of rows) {
    distribution[row.rating] = row.count;
  }
  return distribution;
};

/**
 * Get monthly trend for a clinic (last 12 months).
 */
export const getMonthlyTrend = async (clinicId, doctorId) => {
  const { rows } = await query(
    `SELECT
       TO_CHAR(f.created_at, 'YYYY-MM') AS month,
       AVG(f.rating) AS average_rating,
       COUNT(f.id)::int AS count
     FROM feedbacks f
     JOIN surveys s ON f.survey_id = s.id
     WHERE s.clinic_id = $1
       AND f.doctor_id = $2
     GROUP BY TO_CHAR(f.created_at, 'YYYY-MM')
     ORDER BY month DESC
     LIMIT 12`,
    [clinicId, doctorId],
  );
  return rows;
};

/**
 * Get recent feedbacks for a clinic.
 */
export const getRecentFeedbacks = async (clinicId, doctorId, limit = 10) => {
  const { rows } = await query(
    `SELECT f.id, f.rating, f.comment, f.submitted_via, f.created_at,
                p.full_name AS patient_name, p.id AS patient_id,
                (
                  SELECT JSON_AGG(sr)
                  FROM (
                    SELECT question_text, question_type, answer_value, answer_text
                    FROM survey_responses
                    WHERE feedback_id = f.id
                    ORDER BY id ASC
                  ) sr
                ) AS responses
     FROM feedbacks f
     JOIN surveys s ON f.survey_id = s.id
     LEFT JOIN patients p ON f.patient_id = p.id
     WHERE s.clinic_id = $1
       AND f.doctor_id = $2
     ORDER BY f.created_at DESC
     LIMIT $3`,
    [clinicId, doctorId, limit],
  );
  return rows;
};

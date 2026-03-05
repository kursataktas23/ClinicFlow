import { query } from '../../infrastructure/db/connection.js';

/**
 * Dashboard repository — clinic-wide analytics for the Pulse Dashboard.
 */

/**
 * Get Clinic Health Score data: overall average, 30-day average, trend, total feedbacks.
 */
export const getHealthScoreData = async (clinicId, doctorId) => {
    let doctorFilter = '';
    const params = [clinicId];
    if (doctorId) {
        doctorFilter = ' AND f.doctor_id = $2';
        params.push(doctorId);
    }

    const { rows } = await query(
        `SELECT
            COUNT(f.id)::int AS total_feedbacks,
            AVG(f.rating)::numeric(3,2) AS overall_avg,
            (SELECT AVG(f2.rating)::numeric(3,2) FROM feedbacks f2
             JOIN surveys s2 ON f2.survey_id = s2.id
             WHERE s2.clinic_id = $1 ${doctorId ? 'AND f2.doctor_id = $2' : ''} AND f2.created_at >= NOW() - INTERVAL '30 days') AS avg_30d,
            (SELECT AVG(f3.rating)::numeric(3,2) FROM feedbacks f3
             JOIN surveys s3 ON f3.survey_id = s3.id
             WHERE s3.clinic_id = $1 ${doctorId ? 'AND f3.doctor_id = $2' : ''} AND f3.created_at >= NOW() - INTERVAL '60 days'
               AND f3.created_at < NOW() - INTERVAL '30 days') AS avg_prev_30d
         FROM feedbacks f
         JOIN surveys s ON f.survey_id = s.id
         WHERE s.clinic_id = $1 ${doctorFilter}`,
        params,
    );
    return rows[0];
};

/**
 * Get feedback heatmap data — hourly distribution for the last 30 days.
 */
export const getFeedbackHeatmap = async (clinicId, doctorId) => {
    let doctorFilter = '';
    const params = [clinicId];
    if (doctorId) {
        doctorFilter = ' AND f.doctor_id = $2';
        params.push(doctorId);
    }

    const { rows } = await query(
        `SELECT
            EXTRACT(DOW FROM f.created_at)::int AS day_of_week,
            EXTRACT(HOUR FROM f.created_at)::int AS hour,
            COUNT(f.id)::int AS count
         FROM feedbacks f
         JOIN surveys s ON f.survey_id = s.id
         WHERE s.clinic_id = $1 ${doctorFilter} AND f.created_at >= NOW() - INTERVAL '30 days'
         GROUP BY day_of_week, hour
         ORDER BY day_of_week, hour`,
        params,
    );
    return rows;
};

/**
 * Get churn overview — patient risk distribution.
 */
export const getChurnOverview = async (clinicId, doctorId) => {
    let doctorFilter = '';
    const params = [clinicId];
    if (doctorId) {
        doctorFilter = ' AND doctor_id = $2';
        params.push(doctorId);
    }

    const { rows } = await query(
        `SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE churn_risk_score >= 0.7)::int AS high_risk,
            COUNT(*) FILTER (WHERE churn_risk_score >= 0.4 AND churn_risk_score < 0.7)::int AS medium_risk,
            COUNT(*) FILTER (WHERE churn_risk_score < 0.4)::int AS low_risk,
            AVG(churn_risk_score)::numeric(4,3) AS avg_churn_score
         FROM patients
         WHERE clinic_id = $1 ${doctorFilter}`,
        params,
    );
    return rows[0];
};

/**
 * Get recent feedback stream with AI analysis.
 */
export const getRecentFeedbackStream = async (clinicId, limit = 8, doctorId) => {
    let doctorFilter = '';
    const params = [clinicId, limit];
    if (doctorId) {
        doctorFilter = ' AND f.doctor_id = $3';
        params.push(doctorId);
    }

    const { rows } = await query(
        `SELECT f.id, f.rating, f.comment, f.submitted_via, f.sentiment,
                f.sentiment_score, f.ai_summary, f.ai_tags, f.is_at_risk,
                f.created_at, s.title AS survey_title,
                p.full_name AS patient_name, p.id AS patient_id,
                u.full_name AS doctor_name,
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
         LEFT JOIN users u ON f.doctor_id = u.id
         WHERE s.clinic_id = $1 ${doctorFilter}
         ORDER BY f.created_at DESC
         LIMIT $2`,
        params,
    );
    return rows;
};

/**
 * Get sentiment distribution for the clinic (last 30 days).
 */
export const getSentimentDistribution = async (clinicId, doctorId) => {
    let doctorFilter = '';
    const params = [clinicId];
    if (doctorId) {
        doctorFilter = ' AND f.doctor_id = $2';
        params.push(doctorId);
    }

    const { rows } = await query(
        `SELECT
            COUNT(*) FILTER (WHERE sentiment = 'positive')::int AS positive,
            COUNT(*) FILTER (WHERE sentiment = 'neutral')::int AS neutral,
            COUNT(*) FILTER (WHERE sentiment = 'negative')::int AS negative,
            COUNT(*) FILTER (WHERE sentiment = 'critical')::int AS critical,
            COUNT(*) FILTER (WHERE is_at_risk = true)::int AS at_risk
         FROM feedbacks f
         JOIN surveys s ON f.survey_id = s.id
         WHERE s.clinic_id = $1 ${doctorFilter} AND f.created_at >= NOW() - INTERVAL '30 days'
           AND f.sentiment IS NOT NULL`,
        params,
    );
    return rows[0];
};

/**
 * Get open action items (unresolved alerts).
 */
export const getPendingActions = async (clinicId, limit = 5, doctorId) => {
    let doctorFilter = '';
    const params = [clinicId, limit];
    if (doctorId) {
        doctorFilter = ' AND f.doctor_id = $3';
        params.push(doctorId);
    }

    const { rows } = await query(
        `SELECT a.id, a.severity, a.title, a.description, a.suggested_action, a.created_at,
                p.full_name AS patient_name, p.id AS patient_id,
                u.full_name AS doctor_name
         FROM ai_alerts a
         JOIN feedbacks f ON a.feedback_id = f.id
         LEFT JOIN patients p ON f.patient_id = p.id
         LEFT JOIN users u ON f.doctor_id = u.id
         WHERE a.clinic_id = $1 ${doctorFilter} AND a.status IN ('open', 'acknowledged')
         ORDER BY
           CASE a.severity
             WHEN 'critical' THEN 1
             WHEN 'high' THEN 2
             WHEN 'medium' THEN 3
             ELSE 4
           END,
           a.created_at DESC
         LIMIT $2`,
        params,
    );
    return rows;
};

/**
 * Get breakdown of responses per question across all surveys in the clinic.
 */
export const getQuestionBreakdown = async (clinicId, doctorId) => {
    let doctorFilter = '';
    const params = [clinicId];
    if (doctorId) {
        doctorFilter = ' AND f.doctor_id = $2';
        params.push(doctorId);
    }

    const { rows } = await query(
        `SELECT
            question_text,
            question_type,
            AVG(CASE WHEN question_type IN ('rating', 'nps') THEN answer_value::numeric ELSE NULL END)::numeric(3, 1) as avg_value,
            COUNT(*) as total_answers,
            (
                SELECT answer_text FROM survey_responses sr2
                JOIN feedbacks f2 ON sr2.feedback_id = f2.id
                JOIN surveys s2 ON f2.survey_id = s2.id
                WHERE sr2.question_text = sr.question_text AND sr2.question_type = 'multiple_choice'
                  AND s2.clinic_id = $1 ${doctorId ? 'AND f2.doctor_id = $2' : ''}
                GROUP BY answer_text ORDER BY COUNT(*) DESC LIMIT 1
            ) as top_choice
         FROM survey_responses sr
         JOIN feedbacks f ON sr.feedback_id = f.id
         JOIN surveys s ON f.survey_id = s.id
         WHERE s.clinic_id = $1 ${doctorFilter}
         GROUP BY question_text, question_type
         ORDER BY total_answers DESC`,
        params,
    );
    return rows;
};

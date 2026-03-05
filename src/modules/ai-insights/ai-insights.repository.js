import { query } from '../../infrastructure/db/connection.js';

/**
 * Find alerts by clinic with pagination.
 */
export const findByClinic = async (clinicId, { page = 1, limit = 20, status, severity, doctorId } = {}) => {
    const offset = (page - 1) * limit;
    let sql = `
        SELECT a.*, f.rating, f.comment, f.submitted_via, f.created_at AS feedback_date,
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
        FROM ai_alerts a
        JOIN feedbacks f ON a.feedback_id = f.id
        LEFT JOIN patients p ON f.patient_id = p.id
        WHERE a.clinic_id = $1
    `;
    const params = [clinicId];
    let paramIndex = 2;

    if (doctorId) {
        sql += ` AND f.doctor_id = $${paramIndex}`;
        params.push(doctorId);
        paramIndex++;
    }

    if (status) {
        sql += ` AND a.status = $${paramIndex}`;
        params.push(status);
        paramIndex++;
    }
    if (severity) {
        sql += ` AND a.severity = $${paramIndex}`;
        params.push(severity);
        paramIndex++;
    }

    sql += ` ORDER BY a.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const { rows } = await query(sql, params);

    // Count total
    let countSql = `SELECT COUNT(*)::int AS total FROM ai_alerts a JOIN feedbacks f ON a.feedback_id = f.id WHERE a.clinic_id = $1`;
    const countParams = [clinicId];
    let countIdx = 2;

    if (doctorId) {
        countSql += ` AND f.doctor_id = $${countIdx}`;
        countParams.push(doctorId);
        countIdx++;
    }

    if (status) {
        countSql += ` AND a.status = $${countIdx}`;
        countParams.push(status);
        countIdx++;
    }
    if (severity) {
        countSql += ` AND a.severity = $${countIdx}`;
        countParams.push(severity);
    }
    const { rows: countRows } = await query(countSql, countParams);

    return { data: rows, total: countRows[0].total };
};

/**
 * Find a single alert by ID.
 */
export const findById = async (alertId) => {
    const { rows } = await query(
        `SELECT a.*, f.rating, f.comment, f.submitted_via, f.ai_summary, f.ai_suggested_response, f.ai_tags, f.sentiment, f.sentiment_score,
                f.doctor_id,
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
         FROM ai_alerts a
         JOIN feedbacks f ON a.feedback_id = f.id
         LEFT JOIN patients p ON f.patient_id = p.id
         WHERE a.id = $1`,
        [alertId],
    );
    return rows[0] || null;
};

/**
 * Update alert status.
 */
export const updateStatus = async (alertId, status, userId) => {
    const resolvedFields = ['resolved', 'dismissed'].includes(status)
        ? ', resolved_by = $3, resolved_at = NOW()'
        : '';
    const params = ['resolved', 'dismissed'].includes(status)
        ? [status, alertId, userId]
        : [status, alertId];

    const { rows } = await query(
        `UPDATE ai_alerts SET status = $1, updated_at = NOW()${resolvedFields} WHERE id = $2 RETURNING *`,
        params,
    );
    return rows[0] || null;
};

/**
 * Get alert summary stats for a clinic.
 */
export const getAlertStats = async (clinicId, doctorId) => {
    let sql = `SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE a.status = 'open')::int AS open_count,
            COUNT(*) FILTER (WHERE a.status = 'acknowledged')::int AS acknowledged_count,
            COUNT(*) FILTER (WHERE a.status = 'resolved')::int AS resolved_count,
            COUNT(*) FILTER (WHERE a.severity = 'critical')::int AS critical_count,
            COUNT(*) FILTER (WHERE a.severity = 'high')::int AS high_count
         FROM ai_alerts a`;
    const params = [clinicId];
    let whereClause = ' WHERE a.clinic_id = $1';

    if (doctorId) {
        sql += ' JOIN feedbacks f ON a.feedback_id = f.id';
        whereClause += ' AND f.doctor_id = $2';
        params.push(doctorId);
    }

    const { rows } = await query(sql + whereClause, params);
    return rows[0];
};

/**
 * Get AI dashboard stats for a clinic (sentiment overview + at-risk count).
 */
export const getAIDashboardStats = async (clinicId, doctorId) => {
    const params = [clinicId];
    let doctorClause = '';
    if (doctorId) {
        doctorClause = ' AND f.doctor_id = $2';
        params.push(doctorId);
    }

    const { rows } = await query(
        `SELECT
            COUNT(*)::int AS total_analyzed,
            COUNT(*) FILTER (WHERE f.sentiment = 'positive')::int AS positive_count,
            COUNT(*) FILTER (WHERE f.sentiment = 'neutral')::int AS neutral_count,
            COUNT(*) FILTER (WHERE f.sentiment = 'negative')::int AS negative_count,
            COUNT(*) FILTER (WHERE f.sentiment = 'critical')::int AS critical_count,
            COUNT(*) FILTER (WHERE f.is_at_risk = true)::int AS at_risk_count,
            AVG(f.sentiment_score) AS avg_sentiment_score
         FROM feedbacks f
         JOIN surveys s ON f.survey_id = s.id
         WHERE s.clinic_id = $1 AND f.ai_analyzed_at IS NOT NULL${doctorClause}`,
        params,
    );
    return rows[0];
};

/**
 * Get recent at-risk feedbacks for a clinic.
 */
export const getAtRiskFeedbacks = async (clinicId, limit = 10, doctorId) => {
    const params = [clinicId, limit];
    let doctorClause = '';
    if (doctorId) {
        doctorClause = ' AND f.doctor_id = $3';
        params.push(doctorId);
    }

    const { rows } = await query(
        `SELECT f.id, f.rating, f.comment, f.sentiment, f.ai_summary, f.ai_suggested_response,
                f.ai_tags, f.created_at, f.ai_analyzed_at, s.title AS survey_title,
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
         WHERE s.clinic_id = $1 AND f.is_at_risk = true${doctorClause}
         ORDER BY f.created_at DESC
         LIMIT $2`,
        params,
    );
    return rows;
};

import { query } from '../../infrastructure/db/connection.js';

export const findByClinicId = async (clinicId, { limit, offset, search, doctorId }) => {
    const params = [clinicId];
    let paramIdx = 2;

    let searchClause = '';
    if (search) {
        searchClause = ` AND (full_name ILIKE $${paramIdx} OR phone ILIKE $${paramIdx} OR email ILIKE $${paramIdx})`;
        params.push(`%${search}%`);
        paramIdx++;
    }

    let doctorClause = '';
    if (doctorId) {
        doctorClause = ` AND doctor_id = $${paramIdx}`;
        params.push(doctorId);
        paramIdx++;
    }

    const countResult = await query(
        `SELECT COUNT(*)::int AS total FROM patients WHERE clinic_id = $1${searchClause}${doctorClause}`,
        params,
    );
    const total = countResult.rows[0].total;

    const dataParams = [...params, limit, offset];
    const { rows } = await query(
        `SELECT p.*, u.full_name AS doctor_name
         FROM patients p
         LEFT JOIN users u ON p.doctor_id = u.id
         WHERE p.clinic_id = $1${searchClause}${doctorClause}
         ORDER BY p.last_visit_at DESC
         LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
        dataParams,
    );

    return { rows, total };
};

export const findById = async (id) => {
    const { rows } = await query(
        `SELECT * FROM patients WHERE id = $1`,
        [id],
    );
    return rows[0] || null;
};

export const findByPhone = async (clinicId, phone) => {
    const { rows } = await query(
        `SELECT * FROM patients WHERE clinic_id = $1 AND phone = $2`,
        [clinicId, phone],
    );
    return rows[0] || null;
};

export const findByEmail = async (clinicId, email) => {
    const { rows } = await query(
        `SELECT * FROM patients WHERE clinic_id = $1 AND email = $2`,
        [clinicId, email.toLowerCase()],
    );
    return rows[0] || null;
};

export const create = async ({ clinicId, phone, email, fullName, doctorId }) => {
    const { rows } = await query(
        `INSERT INTO patients (clinic_id, phone, email, full_name, doctor_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [clinicId, phone || null, email ? email.toLowerCase() : null, fullName || null, doctorId || null],
    );
    return rows[0];
};

export const update = async (id, fields) => {
    const setClauses = [];
    const params = [];
    let paramIdx = 1;

    for (const [key, value] of Object.entries(fields)) {
        setClauses.push(`${key} = $${paramIdx}`);
        params.push(value);
        paramIdx++;
    }

    setClauses.push('updated_at = NOW()');
    params.push(id);

    const { rows } = await query(
        `UPDATE patients SET ${setClauses.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
        params,
    );
    return rows[0] || null;
};

export const updateVisitStats = async (id, rating) => {
    // Increment total_visits, update last_visit_at, recalculate lifetime_avg_rating
    const { rows } = await query(
        `UPDATE patients
         SET total_visits = total_visits + 1,
             last_visit_at = NOW(),
             lifetime_avg_rating = (
                 SELECT AVG(f.rating)::numeric(3,2)
                 FROM feedbacks f
                 WHERE f.patient_id = $1
             ),
             updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id],
    );
    return rows[0] || null;
};

export const updateChurnScore = async (id, score) => {
    const { rows } = await query(
        `UPDATE patients SET churn_risk_score = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
        [id, score],
    );
    return rows[0] || null;
};

export const getJourneyFeedbacks = async (patientId, limit = 50) => {
    const { rows } = await query(
        `SELECT f.id, f.rating, f.comment, f.submitted_via, f.sentiment,
                f.sentiment_score, f.ai_summary, f.ai_tags, f.is_at_risk,
                f.created_at, f.ai_analyzed_at,
                s.title AS survey_title,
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
         WHERE f.patient_id = $1
         ORDER BY f.created_at DESC
         LIMIT $2`,
        [patientId, limit],
    );
    return rows;
};

export const getJourneyEvents = async (patientId, limit = 50) => {
    const { rows } = await query(
        `SELECT id, event_type, event_data, created_at
         FROM patient_journey_events
         WHERE patient_id = $1
         ORDER BY created_at DESC
         LIMIT $2`,
        [patientId, limit],
    );
    return rows;
};

export const getLatestChurnAnalysis = async (patientId) => {
    const { rows } = await query(
        `SELECT event_data, created_at
         FROM patient_journey_events
         WHERE patient_id = $1 AND event_type = 'churn_calculated'
         ORDER BY created_at DESC
         LIMIT 1`,
        [patientId],
    );
    return rows[0] || null;
};

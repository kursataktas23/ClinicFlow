import { query } from '../../infrastructure/db/connection.js';

export const findByClinicId = async (clinicId, { limit, offset }) => {
    const countResult = await query(
        'SELECT COUNT(*) FROM surveys WHERE clinic_id = $1 AND deleted_at IS NULL',
        [clinicId],
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const { rows } = await query(
        `SELECT id, title, description, questions, thank_you_message, is_active, created_at, updated_at
     FROM surveys
     WHERE clinic_id = $1 AND deleted_at IS NULL
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
        [clinicId, limit, offset],
    );

    return { rows, total };
};

export const findByIdAndClinic = async (id, clinicId) => {
    const { rows } = await query(
        'SELECT id, title, description, questions, thank_you_message, is_active, created_at, updated_at FROM surveys WHERE id = $1 AND clinic_id = $2 AND deleted_at IS NULL',
        [id, clinicId],
    );
    return rows[0] || null;
};

export const findActiveById = async (id) => {
    const { rows } = await query(
        'SELECT id, clinic_id, title, description, questions, thank_you_message, is_active, created_at, updated_at FROM surveys WHERE id = $1 AND is_active = TRUE AND deleted_at IS NULL',
        [id],
    );
    return rows[0] || null;
};

export const create = async ({ clinicId, title, description, questions, thankYouMessage }) => {
    const { rows } = await query(
        `INSERT INTO surveys (clinic_id, title, description, questions, thank_you_message)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, clinic_id, title, description, questions, thank_you_message, is_active, created_at`,
        [clinicId, title, description, JSON.stringify(questions || []), thankYouMessage],
    );
    return rows[0];
};

export const updateById = async (id, clinicId, fields) => {
    const setClauses = [];
    const params = [];
    let paramIdx = 1;

    // Convert camelCase to snake_case for DB fields if necessary
    const map = {
        thankYouMessage: 'thank_you_message',
    };

    for (const [key, value] of Object.entries(fields)) {
        const dbField = map[key] || key;
        setClauses.push(`${dbField} = $${paramIdx}`);
        params.push(key === 'questions' ? JSON.stringify(value) : value);
        paramIdx++;
    }

    setClauses.push('updated_at = NOW()');
    const idIdx = paramIdx;
    const clinicIdIdx = paramIdx + 1;
    params.push(id, clinicId);

    const { rows } = await query(
        `UPDATE surveys SET ${setClauses.join(', ')}
     WHERE id = $${idIdx} AND clinic_id = $${clinicIdIdx} AND deleted_at IS NULL
     RETURNING id, clinic_id, title, description, questions, thank_you_message, is_active, updated_at`,
        params,
    );
    return rows[0] || null;
};

export const softDelete = async (id, clinicId) => {
    const { rowCount } = await query(
        'UPDATE surveys SET deleted_at = NOW() WHERE id = $1 AND clinic_id = $2 AND deleted_at IS NULL',
        [id, clinicId],
    );
    return rowCount > 0;
};

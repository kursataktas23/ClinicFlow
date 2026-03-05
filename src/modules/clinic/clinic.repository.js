import { query } from '../../infrastructure/db/connection.js';

export const findByIdActive = async (clinicId) => {
    const { rows } = await query(
        `SELECT id, name, stripe_customer_id, subscription_status, subscription_plan,
            subscription_ends_at, is_active, created_at
     FROM clinics WHERE id = $1 AND deleted_at IS NULL`,
        [clinicId],
    );
    return rows[0] || null;
};

export const findAll = async ({ limit, offset, status }) => {
    const conditions = ['deleted_at IS NULL'];
    const params = [];
    let paramIdx = 1;

    if (status) {
        conditions.push(`subscription_status = $${paramIdx}`);
        params.push(status);
        paramIdx++;
    }

    const where = conditions.join(' AND ');
    const countResult = await query(`SELECT COUNT(*) FROM clinics WHERE ${where}`, params);
    const total = parseInt(countResult.rows[0].count, 10);

    const dataResult = await query(
        `SELECT id, name, subscription_status, subscription_plan, is_active, created_at
     FROM clinics WHERE ${where}
     ORDER BY created_at DESC
     LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
        [...params, limit, offset],
    );

    return { rows: dataResult.rows, total };
};

export const updateById = async (clinicId, fields) => {
    const setClauses = [];
    const params = [];
    let paramIdx = 1;

    for (const [key, value] of Object.entries(fields)) {
        setClauses.push(`${key} = $${paramIdx}`);
        params.push(value);
        paramIdx++;
    }

    setClauses.push(`updated_at = NOW()`);
    params.push(clinicId);

    const { rows } = await query(
        `UPDATE clinics SET ${setClauses.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
        params,
    );
    return rows[0] || null;
};

export const findExpiredSubscriptions = async () => {
    const { rows } = await query(
        `SELECT id FROM clinics
     WHERE subscription_status IN ('past_due', 'canceled')
       AND is_active = TRUE
       AND deleted_at IS NULL`,
    );
    return rows;
};

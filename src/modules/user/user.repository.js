import { query } from '../../infrastructure/db/connection.js';

/**
 * Find users belonging to a clinic with pagination.
 */
export const findByClinicId = async (clinicId, { limit, offset, role, search }) => {
    const conditions = ['u.clinic_id = $1', 'u.deleted_at IS NULL'];
    const params = [clinicId];
    let paramIdx = 2;

    if (role) {
        conditions.push(`u.role = $${paramIdx}`);
        params.push(role);
        paramIdx++;
    }

    if (search) {
        conditions.push(`u.email ILIKE $${paramIdx}`);
        params.push(`%${search}%`);
        paramIdx++;
    }

    const where = conditions.join(' AND ');

    const countResult = await query(
        `SELECT COUNT(*) FROM users u WHERE ${where}`,
        params,
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const dataResult = await query(
        `SELECT id, email, full_name, role, is_active, last_login_at, created_at
     FROM users u
     WHERE ${where}
     ORDER BY created_at DESC
     LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
        [...params, limit, offset],
    );

    return { rows: dataResult.rows, total };
};

/**
 * Find all users across clinics (super_admin).
 */
export const findAll = async ({ limit, offset, role, search }) => {
    const conditions = ['deleted_at IS NULL'];
    const params = [];
    let paramIdx = 1;

    if (role) {
        conditions.push(`role = $${paramIdx}`);
        params.push(role);
        paramIdx++;
    }

    if (search) {
        conditions.push(`email ILIKE $${paramIdx}`);
        params.push(`%${search}%`);
        paramIdx++;
    }

    const where = conditions.join(' AND ');

    const countResult = await query(`SELECT COUNT(*) FROM users WHERE ${where}`, params);
    const total = parseInt(countResult.rows[0].count, 10);

    const dataResult = await query(
        `SELECT id, email, full_name, role, clinic_id, is_active, last_login_at, created_at
     FROM users WHERE ${where}
     ORDER BY created_at DESC
     LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
        [...params, limit, offset],
    );

    return { rows: dataResult.rows, total };
};

/**
 * Create a user within a specific clinic.
 */
export const create = async ({ clinicId, email, hashedPassword, role, fullName }) => {
    const { rows } = await query(
        `INSERT INTO users (clinic_id, email, password, role, full_name)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, email, full_name, role, clinic_id, is_active, created_at`,
        [clinicId, email, hashedPassword, role, fullName || null],
    );
    return rows[0];
};

export const findByEmail = async (email) => {
    const { rows } = await query(
        'SELECT id FROM users WHERE email = $1 AND deleted_at IS NULL',
        [email],
    );
    return rows[0] || null;
};

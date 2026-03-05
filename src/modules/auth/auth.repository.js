import { query, getClient } from '../../infrastructure/db/connection.js';

export const findUserByEmail = async (email) => {
    const { rows } = await query(
        'SELECT * FROM users WHERE email = $1 AND deleted_at IS NULL',
        [email],
    );
    return rows[0] || null;
};

export const findUserById = async (id) => {
    const { rows } = await query(
        'SELECT id, email, role, clinic_id, is_active, created_at FROM users WHERE id = $1 AND deleted_at IS NULL',
        [id],
    );
    return rows[0] || null;
};

/**
 * Creates a clinic and an admin user within a single transaction.
 * Ensures atomicity — both succeed or both roll back.
 *
 * @param {{ clinicName: string, email: string, hashedPassword: string }} data
 * @returns {{ user: object, clinic: object }}
 */
export const createClinicWithAdmin = async ({ clinicName, email, hashedPassword }) => {
    const client = await getClient();
    try {
        await client.query('BEGIN');

        const { rows: [clinic] } = await client.query(
            `INSERT INTO clinics (name) VALUES ($1) RETURNING *`,
            [clinicName],
        );

        const { rows: [user] } = await client.query(
            `INSERT INTO users (clinic_id, email, password, role)
       VALUES ($1, $2, $3, 'clinic_admin')
       RETURNING id, email, role, clinic_id, is_active, created_at`,
            [clinic.id, email, hashedPassword],
        );

        await client.query('COMMIT');
        return { user, clinic };
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
};

export const updateLastLogin = async (userId) => {
    await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [userId]);
};

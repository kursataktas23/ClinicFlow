import { query } from '../../infrastructure/db/connection.js';

export const createPayment = async ({ clinicId, stripeSessionId, amount, currency, status }) => {
    const { rows } = await query(
        `INSERT INTO payments (clinic_id, stripe_session_id, amount, currency, status)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [clinicId, stripeSessionId, amount || 0, currency || 'usd', status || 'pending'],
    );
    return rows[0];
};

export const updatePaymentBySessionId = async (sessionId, fields) => {
    const setClauses = [];
    const params = [];
    let idx = 1;
    for (const [key, value] of Object.entries(fields)) {
        setClauses.push(`${key} = $${idx}`);
        params.push(value);
        idx++;
    }
    params.push(sessionId);
    await query(
        `UPDATE payments SET ${setClauses.join(', ')} WHERE stripe_session_id = $${idx}`,
        params,
    );
};

// ─── Webhook Events (Idempotency) ───

export const findWebhookEvent = async (provider, eventId) => {
    const { rows } = await query(
        'SELECT id FROM webhook_events WHERE provider = $1 AND event_id = $2',
        [provider, eventId],
    );
    return rows[0] || null;
};

export const createWebhookEvent = async ({ provider, eventId, payload }) => {
    const { rows } = await query(
        `INSERT INTO webhook_events (provider, event_id, payload)
     VALUES ($1, $2, $3) RETURNING id`,
        [provider, eventId, JSON.stringify(payload)],
    );
    return rows[0];
};

export const markWebhookProcessed = async (provider, eventId) => {
    await query(
        'UPDATE webhook_events SET processed = TRUE WHERE provider = $1 AND event_id = $2',
        [provider, eventId],
    );
};

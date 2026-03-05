import { query } from '../../infrastructure/db/connection.js';

export const create = async ({ surveyId, rating, comment, submittedVia, ipAddress, patientId, doctorId }) => {
    const { rows } = await query(
        `INSERT INTO feedbacks (survey_id, rating, comment, submitted_via, ip_address, patient_id, doctor_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, survey_id, rating, comment, submitted_via, patient_id, doctor_id, created_at`,
        [surveyId, rating, comment || null, submittedVia || 'link', ipAddress || null, patientId || null, doctorId || null],
    );
    return rows[0];
};

import { Worker } from 'bullmq';
import { redisConnection } from '../../infrastructure/redis/redis.connection.js';
import { sendMail, buildSurveyEmailHtml } from '../../infrastructure/mail/mail.service.js';
import { sendSMS, buildSurveySmsMessage } from '../../infrastructure/sms/sms.service.js';
import { query } from '../../infrastructure/db/connection.js';
import logger from '../../utils/logger.js';

const logNotification = async ({ clinicId, type, recipient, status, errorMessage }) => {
    await query(
        `INSERT INTO notifications (clinic_id, type, recipient, status, error_message)
     VALUES ($1, $2, $3, $4, $5)`,
        [clinicId, type, recipient, status, errorMessage || null],
    );
};

const worker = new Worker(
    'notification',
    async (job) => {
        const { email, phone, surveyLink, clinicId, clinicName } = job.data;

        logger.info(`[NotificationWorker] Processing job ${job.id}: ${job.name}`);

        // Send email
        if (email) {
            try {
                const html = buildSurveyEmailHtml(surveyLink, clinicName);
                await sendMail(email, 'Geri Bildiriminizi Bekliyoruz', html);
                await logNotification({ clinicId, type: 'email', recipient: email, status: 'sent' });
            } catch (err) {
                await logNotification({ clinicId, type: 'email', recipient: email, status: 'failed', errorMessage: err.message });
                throw err; // Triggers retry
            }
        }

        // Send SMS
        if (phone) {
            try {
                const message = buildSurveySmsMessage(surveyLink, clinicName);
                await sendSMS(phone, message);
                await logNotification({ clinicId, type: 'sms', recipient: phone, status: 'sent' });
            } catch (err) {
                await logNotification({ clinicId, type: 'sms', recipient: phone, status: 'failed', errorMessage: err.message });
                throw err;
            }
        }
    },
    {
        connection: redisConnection,
        concurrency: 5,
    },
);

worker.on('completed', (job) => {
    logger.info(`[NotificationWorker] Job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
    logger.error(`[NotificationWorker] Job ${job?.id} failed: ${err.message}`);
});

export default worker;

import { notificationQueue } from '../queues/notification.queue.js';

/**
 * Dispatch a survey notification job (mail + SMS).
 * Uses jobId for idempotency — same survey+patient won't be queued twice.
 */
export const dispatchSurveyNotification = async (payload) => {
    const { surveyId, patientId } = payload;
    await notificationQueue.add('send-survey', payload, {
        jobId: `survey-${surveyId}-${patientId}`,
    });
};

/**
 * Dispatch a delayed reminder notification.
 */
export const dispatchReminderNotification = async (payload) => {
    await notificationQueue.add('send-reminder', payload, {
        delay: 1000 * 60 * 60 * 24, // 24 hours
        jobId: `reminder-${payload.surveyId}-${payload.patientId}`,
    });
};

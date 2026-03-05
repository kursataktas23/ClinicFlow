import { billingQueue } from '../queues/billing.queue.js';

/**
 * Dispatch clinic deactivation job.
 */
export const dispatchDeactivateClinic = async (payload) => {
    await billingQueue.add('deactivate-clinic', payload, {
        jobId: `deactivate-${payload.clinicId}`,
    });
};

/**
 * Dispatch materialized view refresh job.
 */
export const dispatchRefreshDoctorRatings = async () => {
    await billingQueue.add('refresh-doctor-ratings', {}, {
        jobId: `refresh-ratings-${Date.now()}`,
    });
};

import { churnQueue } from '../queues/churn.queue.js';

/**
 * Dispatch a churn recalculation job for a single patient.
 * Triggered after every feedback submission with a patient_id.
 */
export const dispatchChurnRecalculation = async ({ patientId, clinicId }) => {
    await churnQueue.add('recalculate-patient', { patientId, clinicId }, {
        jobId: `churn-${patientId}-${Date.now()}`,
    });
};

/**
 * Dispatch a batch churn recalculation for all patients in a clinic.
 * Triggered by daily cron.
 */
export const dispatchBatchChurnRecalculation = async ({ clinicId }) => {
    await churnQueue.add('batch-recalculate', { clinicId }, {
        jobId: `churn-batch-${clinicId}-${Date.now()}`,
    });
};

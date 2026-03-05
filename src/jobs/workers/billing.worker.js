import { Worker } from 'bullmq';
import { redisConnection } from '../../infrastructure/redis/redis.connection.js';
import { deactivateClinic } from '../../modules/clinic/clinic.service.js';
import { refreshDoctorRatingsView } from '../../infrastructure/db/views.js';
import logger from '../../utils/logger.js';

const worker = new Worker(
    'billing',
    async (job) => {
        logger.info(`[BillingWorker] Processing job ${job.id}: ${job.name}`);

        switch (job.name) {
            case 'deactivate-clinic': {
                const { clinicId } = job.data;
                await deactivateClinic(clinicId);
                logger.info(`Clinic ${clinicId} deactivated`);
                break;
            }
            case 'refresh-doctor-ratings': {
                await refreshDoctorRatingsView();
                break;
            }
            default:
                logger.warn(`Unknown billing job: ${job.name}`);
        }
    },
    {
        connection: redisConnection,
        concurrency: 3,
    },
);

worker.on('completed', (job) => {
    logger.info(`[BillingWorker] Job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
    logger.error(`[BillingWorker] Job ${job?.id} failed: ${err.message}`);
});

export default worker;

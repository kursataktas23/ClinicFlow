import { Queue } from 'bullmq';
import { redisConnection } from '../../infrastructure/redis/redis.connection.js';

export const churnQueue = new Queue('churn-analysis', {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 15000 },
        removeOnComplete: true,
        removeOnFail: false,
    },
});

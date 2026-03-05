import { Queue } from 'bullmq';
import { redisConnection } from '../../infrastructure/redis/redis.connection.js';

export const notificationQueue = new Queue('notification', {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: true,
        removeOnFail: false,
    },
});

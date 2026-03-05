import { Queue } from 'bullmq';
import { redisConnection } from '../../infrastructure/redis/redis.connection.js';

export const aiQueue = new Queue('ai-analysis', {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 10000 },
        removeOnComplete: true,
        removeOnFail: false,
    },
});

import { Redis } from 'ioredis';
import config from '../../config/index.js';
import logger from '../../utils/logger.js';

export const redisConnection = new Redis({
    host: config.redis.host,
    port: config.redis.port,
    maxRetriesPerRequest: null, // Required by BullMQ
});

redisConnection.on('connect', () => {
    logger.debug('Redis connection established');
});

redisConnection.on('error', (err) => {
    logger.error('Redis connection error', { error: err.message });
});

export default redisConnection;

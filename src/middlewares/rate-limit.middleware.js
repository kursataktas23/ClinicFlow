import { AppError } from '../utils/AppError.js';
import redisConnection from '../infrastructure/redis/redis.connection.js';
import { RATE_LIMIT } from '../config/constants.js';

/**
 * Redis-based sliding window rate limiter factory.
 * Uses sorted sets for precise sliding window counting.
 *
 * @param {{ max: number, windowSeconds: number, keyPrefix?: string, keyFn?: (req) => string }} options
 * @returns {import('express').RequestHandler}
 */
const rateLimitMiddleware = ({
    max = RATE_LIMIT.GENERAL_MAX,
    windowSeconds = RATE_LIMIT.GENERAL_WINDOW_SECONDS,
    keyPrefix = 'rl',
    keyFn,
} = {}) => async (req, _res, next) => {
    try {
        const identifier = keyFn ? keyFn(req) : req.ip;
        const key = `${keyPrefix}:${identifier}`;
        const now = Date.now();
        const windowStart = now - windowSeconds * 1000;

        const multi = redisConnection.multi();
        // Remove entries outside the window
        multi.zremrangebyscore(key, 0, windowStart);
        // Count entries in the window
        multi.zcard(key);
        // Add current request
        multi.zadd(key, now, `${now}:${Math.random()}`);
        // Set expiry on the key
        multi.expire(key, windowSeconds);

        const results = await multi.exec();
        const count = results[1][1]; // zcard result

        if (count >= max) {
            return next(new AppError('Too many requests. Please try again later.', 429));
        }

        next();
    } catch (err) {
        // If Redis is down, allow the request through (fail-open)
        next();
    }
};

export default rateLimitMiddleware;

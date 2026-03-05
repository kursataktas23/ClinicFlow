import logger from '../utils/logger.js';

/**
 * Logs every incoming HTTP request with method, URL, status and duration.
 */
const requestLogger = (req, res, next) => {
    const start = Date.now();

    res.on('finish', () => {
        logger.http({
            method: req.method,
            url: req.originalUrl,
            status: res.statusCode,
            duration: `${Date.now() - start}ms`,
            ip: req.ip,
        });
    });

    next();
};

export default requestLogger;

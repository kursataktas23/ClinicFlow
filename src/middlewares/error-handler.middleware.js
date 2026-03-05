import logger from '../utils/logger.js';
import { sendError } from '../utils/response.js';

/**
 * Global error handler — must be registered LAST in the middleware chain.
 * Has 4 parameters so Express recognises it as an error-handling middleware.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
    const statusCode = err.statusCode || 500;

    if (!err.isOperational) {
        logger.error('Unexpected error', { error: err.message, stack: err.stack });
    }

    sendError(res, {
        statusCode,
        message: err.message || 'Internal Server Error',
        errors: err.errors || [],
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });
};

export default errorHandler;

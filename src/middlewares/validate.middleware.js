import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

/**
 * Factory that returns a middleware validating req.body against a Zod schema.
 * Converts ZodError into AppError(400) with structured field errors.
 *
 * @param {import('zod').ZodSchema} schema
 * @returns {import('express').RequestHandler}
 */
const validate = (schema) => (req, _res, next) => {
    try {
        req.body = schema.parse(req.body);
        next();
    } catch (err) {
        if (err instanceof ZodError) {
            const errors = err.errors.map((e) => ({
                field: e.path.join('.'),
                message: e.message,
            }));
            next(new AppError('Validation failed', 400, errors));
        } else {
            next(err);
        }
    }
};

export default validate;

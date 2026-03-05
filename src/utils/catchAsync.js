/**
 * Wraps an async express handler so thrown errors are forwarded to next().
 * Eliminates try/catch boilerplate in every controller method.
 *
 * @param {Function} fn - async (req, res, next) => {}
 * @returns {Function}
 */
const catchAsync = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

export default catchAsync;

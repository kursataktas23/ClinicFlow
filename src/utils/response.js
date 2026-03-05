/**
 * Send a standardized success response.
 *
 * @param {import('express').Response} res
 * @param {object} options
 * @param {number}  [options.statusCode=200]
 * @param {string}  [options.message='Success']
 * @param {*}       [options.data=null]
 * @param {object}  [options.meta=undefined]  pagination meta
 */
export const sendSuccess = (res, { statusCode = 200, message = 'Success', data = null, meta } = {}) => {
    const body = { success: true, message, data };
    if (meta) body.meta = meta;
    return res.status(statusCode).json(body);
};

/**
 * Send a standardized error response (used by error-handler middleware).
 *
 * @param {import('express').Response} res
 * @param {object} options
 */
export const sendError = (res, { statusCode = 500, message = 'Internal Server Error', errors = [], stack } = {}) => {
    const body = { success: false, message, errors };
    if (stack) body.stack = stack;
    return res.status(statusCode).json(body);
};

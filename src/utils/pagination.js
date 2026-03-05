import { PAGINATION } from '../config/constants.js';

/**
 * Parse page & limit from query params with safe bounds.
 *
 * @param {object} query - req.query
 * @returns {{ page: number, limit: number, offset: number }}
 */
export const parsePagination = (query = {}) => {
    let page = parseInt(query.page, 10) || PAGINATION.DEFAULT_PAGE;
    let limit = parseInt(query.limit, 10) || PAGINATION.DEFAULT_LIMIT;

    if (page < 1) page = 1;
    if (limit < 1) limit = 1;
    if (limit > PAGINATION.MAX_LIMIT) limit = PAGINATION.MAX_LIMIT;

    const offset = (page - 1) * limit;
    return { page, limit, offset };
};

/**
 * Build pagination meta object for response.
 *
 * @param {number} page
 * @param {number} limit
 * @param {number} total
 * @returns {{ page: number, limit: number, total: number, totalPages: number }}
 */
export const buildMeta = (page, limit, total) => ({
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1,
});

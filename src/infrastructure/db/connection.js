import pg from 'pg';
import config from '../../config/index.js';
import logger from '../../utils/logger.js';

const { Pool } = pg;

const pool = new Pool({
    connectionString: config.db.connectionString,
});

pool.on('connect', () => {
    logger.debug('New database connection established');
});

pool.on('error', (err) => {
    logger.error('Unexpected database pool error', { error: err.message });
});

/**
 * Execute a parameterized query.
 *
 * @param {string} text - SQL query string with $1, $2 placeholders
 * @param {Array}  params - Parameter values
 * @returns {Promise<import('pg').QueryResult>}
 */
export const query = (text, params) => pool.query(text, params);

/**
 * Acquire a client from the pool for transactions.
 * Caller must call client.release() when done.
 *
 * @returns {Promise<import('pg').PoolClient>}
 */
export const getClient = () => pool.connect();

export default pool;

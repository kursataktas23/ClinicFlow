import { query } from './connection.js';
import logger from '../../utils/logger.js';

/**
 * Refresh the doctor_ratings materialized view.
 * Uses CONCURRENTLY so reads are not blocked during refresh.
 */
export const refreshDoctorRatingsView = async () => {
    try {
        await query('REFRESH MATERIALIZED VIEW CONCURRENTLY doctor_ratings');
        logger.info('Doctor ratings materialized view refreshed');
    } catch (err) {
        // CONCURRENTLY requires a unique index; fall back to non-concurrent
        if (err.message.includes('CONCURRENTLY')) {
            await query('REFRESH MATERIALIZED VIEW doctor_ratings');
            logger.info('Doctor ratings materialized view refreshed (non-concurrent)');
        } else {
            throw err;
        }
    }
};

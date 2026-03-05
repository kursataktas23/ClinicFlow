import './jobs/workers/notification.worker.js';
import './jobs/workers/billing.worker.js';
import './jobs/workers/ai.worker.js';
import './jobs/workers/churn.worker.js';
import './cron/index.js';
import logger from './utils/logger.js';

logger.info('🔄 ClinicFlow Worker process started');

const shutdown = (signal) => {
    logger.info(`${signal} received. Worker shutting down...`);
    process.exit(0);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (err) => {
    logger.error('Worker unhandled rejection', { error: err.message, stack: err.stack });
    process.exit(1);
});

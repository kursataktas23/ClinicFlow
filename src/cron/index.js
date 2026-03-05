import cron from 'node-cron';
import { dispatchDeactivateClinic, dispatchRefreshDoctorRatings } from '../jobs/producers/billing.producer.js';
import { dispatchBatchChurnRecalculation } from '../jobs/producers/churn.producer.js';
import * as clinicRepo from '../modules/clinic/clinic.repository.js';
import { query } from '../infrastructure/db/connection.js';
import logger from '../utils/logger.js';

// Every day at 02:00 — check expired subscriptions
cron.schedule('0 2 * * *', async () => {
    logger.info('[Cron] Running subscription expiration check...');
    try {
        const expired = await clinicRepo.findExpiredSubscriptions();
        for (const clinic of expired) {
            await dispatchDeactivateClinic({ clinicId: clinic.id });
        }
        logger.info(`[Cron] Dispatched ${expired.length} deactivation job(s)`);
    } catch (err) {
        logger.error('[Cron] Subscription check failed', { error: err.message });
    }
});

// Every hour — refresh doctor ratings materialized view
cron.schedule('0 * * * *', async () => {
    logger.info('[Cron] Refreshing doctor ratings view...');
    try {
        await dispatchRefreshDoctorRatings();
    } catch (err) {
        logger.error('[Cron] Doctor ratings refresh failed', { error: err.message });
    }
});

// Every day at 03:00 — batch churn recalculation for all active clinics
cron.schedule('0 3 * * *', async () => {
    logger.info('[Cron] Running batch churn recalculation...');
    try {
        const { rows: clinics } = await query(
            `SELECT id FROM clinics WHERE is_active = true AND subscription_status = 'active'`,
        );
        for (const clinic of clinics) {
            await dispatchBatchChurnRecalculation({ clinicId: clinic.id });
        }
        logger.info(`[Cron] Dispatched batch churn for ${clinics.length} clinic(s)`);
    } catch (err) {
        logger.error('[Cron] Batch churn recalculation failed', { error: err.message });
    }
});

logger.info('⏰ Cron jobs registered');

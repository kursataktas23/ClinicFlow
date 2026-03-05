import { AppError } from '../utils/AppError.js';
import { ROLES, SUBSCRIPTION_STATUS } from '../config/constants.js';
import { query } from '../infrastructure/db/connection.js';

/**
 * Subscription check middleware.
 * Blocks requests from clinics without an active subscription.
 * super_admin bypasses this check.
 */
const subscriptionMiddleware = async (req, _res, next) => {
    try {
        // Super admins bypass subscription check
        if (req.user.role === ROLES.SUPER_ADMIN) {
            return next();
        }

        if (!req.user.clinic_id) {
            return next(new AppError('No clinic associated with this account', 403));
        }

        const { rows } = await query(
            'SELECT subscription_status, is_active FROM clinics WHERE id = $1 AND deleted_at IS NULL',
            [req.user.clinic_id],
        );

        const clinic = rows[0];
        if (!clinic) {
            return next(new AppError('Clinic not found', 404));
        }

        if (!clinic.is_active) {
            return next(new AppError('Clinic has been deactivated', 403));
        }

        if (clinic.subscription_status !== SUBSCRIPTION_STATUS.ACTIVE) {
            return next(new AppError('Active subscription required', 402));
        }

        // Attach clinic info to request for downstream use
        req.clinic = clinic;
        next();
    } catch (err) {
        if (err instanceof AppError) return next(err);
        next(err);
    }
};

export default subscriptionMiddleware;

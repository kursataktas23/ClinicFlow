import { Router } from 'express';
import * as reportController from './report.controller.js';
import authMiddleware from '../../middlewares/auth.middleware.js';
import roleMiddleware from '../../middlewares/role.middleware.js';
import subscriptionMiddleware from '../../middlewares/subscription.middleware.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

// Clinic pulse dashboard — real-time overview
router.get(
    '/dashboard',
    authMiddleware,
    subscriptionMiddleware,
    roleMiddleware([ROLES.CLINIC_ADMIN, ROLES.DOCTOR]),
    reportController.getClinicDashboard,
);

router.get(
    '/doctor/:id',
    authMiddleware,
    subscriptionMiddleware,
    roleMiddleware([ROLES.CLINIC_ADMIN, ROLES.DOCTOR]),
    reportController.getDoctorReport,
);

export default router;

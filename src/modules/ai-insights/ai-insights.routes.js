import { Router } from 'express';
import * as aiInsightsController from './ai-insights.controller.js';
import authMiddleware from '../../middlewares/auth.middleware.js';
import roleMiddleware from '../../middlewares/role.middleware.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

// All routes require auth + clinic_admin/doctor role
router.use(authMiddleware, roleMiddleware([ROLES.CLINIC_ADMIN, ROLES.DOCTOR]));

// Dashboard overview
router.get('/dashboard', aiInsightsController.getDashboard);

// Alerts list
router.get('/alerts', aiInsightsController.getAlerts);

// Alert detail
router.get('/alerts/:id', aiInsightsController.getAlertDetail);

// Update alert status
router.patch('/alerts/:id/status', aiInsightsController.updateAlertStatus);

export default router;

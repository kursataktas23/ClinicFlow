import { Router } from 'express';
import * as billingController from './billing.controller.js';
import authMiddleware from '../../middlewares/auth.middleware.js';
import roleMiddleware from '../../middlewares/role.middleware.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

router.post(
    '/create-checkout',
    authMiddleware,
    roleMiddleware([ROLES.CLINIC_ADMIN]),
    billingController.createCheckout,
);

// Webhook — no auth (Stripe signature instead), raw body
router.post('/webhook', ...billingController.webhook);

export default router;

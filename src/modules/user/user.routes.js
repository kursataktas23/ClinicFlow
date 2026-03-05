import { Router } from 'express';
import * as userController from './user.controller.js';
import authMiddleware from '../../middlewares/auth.middleware.js';
import roleMiddleware from '../../middlewares/role.middleware.js';
import subscriptionMiddleware from '../../middlewares/subscription.middleware.js';
import validate from '../../middlewares/validate.middleware.js';
import { createUserSchema } from './user.schema.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

// All user routes require auth + subscription
router.use(authMiddleware, subscriptionMiddleware);

router.get(
    '/',
    roleMiddleware([ROLES.SUPER_ADMIN, ROLES.CLINIC_ADMIN]),
    userController.listUsers,
);

router.post(
    '/',
    roleMiddleware([ROLES.SUPER_ADMIN, ROLES.CLINIC_ADMIN]),
    validate(createUserSchema),
    userController.createUser,
);

export default router;

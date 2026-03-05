import { Router } from 'express';
import * as surveyController from './survey.controller.js';
import authMiddleware from '../../middlewares/auth.middleware.js';
import roleMiddleware from '../../middlewares/role.middleware.js';
import subscriptionMiddleware from '../../middlewares/subscription.middleware.js';
import validate from '../../middlewares/validate.middleware.js';
import { createSurveySchema, updateSurveySchema, dispatchSurveySchema } from './survey.schema.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

router.use(authMiddleware, subscriptionMiddleware);

router.get(
    '/',
    roleMiddleware([ROLES.CLINIC_ADMIN, ROLES.DOCTOR]),
    surveyController.listSurveys,
);

router.post(
    '/',
    roleMiddleware([ROLES.CLINIC_ADMIN]),
    validate(createSurveySchema),
    surveyController.createSurvey,
);

router.put(
    '/:id',
    roleMiddleware([ROLES.CLINIC_ADMIN]),
    validate(updateSurveySchema),
    surveyController.updateSurvey,
);

router.get(
    '/:id',
    roleMiddleware([ROLES.CLINIC_ADMIN, ROLES.DOCTOR]),
    surveyController.getSurvey,
);

router.delete(
    '/:id',
    roleMiddleware([ROLES.CLINIC_ADMIN]),
    surveyController.deleteSurvey,
);

router.post(
    '/:id/dispatch',
    roleMiddleware([ROLES.CLINIC_ADMIN, ROLES.DOCTOR]),
    validate(dispatchSurveySchema),
    surveyController.dispatchSurvey,
);

export default router;

import { Router } from 'express';
import * as patientController from './patient.controller.js';
import authMiddleware from '../../middlewares/auth.middleware.js';
import roleMiddleware from '../../middlewares/role.middleware.js';
import subscriptionMiddleware from '../../middlewares/subscription.middleware.js';
import validate from '../../middlewares/validate.middleware.js';
import { createPatientSchema, updatePatientSchema } from './patient.schema.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

router.use(authMiddleware, subscriptionMiddleware);

// List patients — clinic admin and doctor
router.get(
    '/',
    roleMiddleware([ROLES.CLINIC_ADMIN, ROLES.DOCTOR]),
    patientController.listPatients,
);

// Get single patient
router.get(
    '/:id',
    roleMiddleware([ROLES.CLINIC_ADMIN, ROLES.DOCTOR]),
    patientController.getPatient,
);

// Get patient journey (profile + all feedbacks)
router.get(
    '/:id/journey',
    roleMiddleware([ROLES.CLINIC_ADMIN, ROLES.DOCTOR]),
    patientController.getPatientJourney,
);

// Create patient manually
router.post(
    '/',
    roleMiddleware([ROLES.CLINIC_ADMIN, ROLES.DOCTOR]),
    validate(createPatientSchema),
    patientController.createPatient,
);

// Update patient
router.put(
    '/:id',
    roleMiddleware([ROLES.CLINIC_ADMIN]),
    validate(updatePatientSchema),
    patientController.updatePatient,
);

export default router;

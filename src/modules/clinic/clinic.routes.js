import { Router } from 'express';
import * as clinicController from './clinic.controller.js';
import authMiddleware from '../../middlewares/auth.middleware.js';

const router = Router();

router.get('/me', authMiddleware, clinicController.getMyClinic);

export default router;

import { Router } from 'express';
import authMiddleware from '../../middlewares/auth.middleware.js';
import roleMiddleware from '../../middlewares/role.middleware.js';
import { ROLES } from '../../config/constants.js';
import * as clinicRepo from '../clinic/clinic.repository.js';
import { sendSuccess } from '../../utils/response.js';
import { parsePagination, buildMeta } from '../../utils/pagination.js';
import catchAsync from '../../utils/catchAsync.js';

const router = Router();

router.use(authMiddleware, roleMiddleware([ROLES.SUPER_ADMIN]));

router.get(
    '/clinics',
    catchAsync(async (req, res) => {
        const { page, limit, offset } = parsePagination(req.query);
        const { status } = req.query;

        const { rows, total } = await clinicRepo.findAll({ limit, offset, status });

        sendSuccess(res, {
            data: rows,
            meta: buildMeta(page, limit, total),
        });
    }),
);

export default router;

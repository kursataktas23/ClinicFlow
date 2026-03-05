import { Router } from 'express';
import * as feedbackController from './feedback.controller.js';
import validate from '../../middlewares/validate.middleware.js';
import rateLimitMiddleware from '../../middlewares/rate-limit.middleware.js';
import { submitFeedbackSchema } from './feedback.schema.js';
import { RATE_LIMIT } from '../../config/constants.js';

const router = Router();

// Public endpoint — rate limited per IP
router.get(
    '/:survey_id',
    feedbackController.getPublicSurvey,
);

router.post(
    '/:survey_id',
    rateLimitMiddleware({
        max: RATE_LIMIT.FEEDBACK_MAX,
        windowSeconds: RATE_LIMIT.FEEDBACK_WINDOW_SECONDS,
        keyPrefix: 'rl:feedback',
    }),
    validate(submitFeedbackSchema),
    feedbackController.submitFeedback,
);

export default router;

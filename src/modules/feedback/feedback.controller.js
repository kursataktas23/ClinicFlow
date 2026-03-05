import * as feedbackService from './feedback.service.js';
import * as surveyService from '../survey/survey.service.js';
import { sendSuccess } from '../../utils/response.js';
import catchAsync from '../../utils/catchAsync.js';

export const getPublicSurvey = catchAsync(async (req, res) => {
    const survey = await surveyService.getPublicSurvey(req.params.survey_id);
    sendSuccess(res, { data: survey });
});

export const submitFeedback = catchAsync(async (req, res) => {
    const feedback = await feedbackService.submitFeedback(
        req.params.survey_id,
        req.body,
        {
            channel: req.query.via || 'link',
            ipAddress: req.ip,
            phone: req.query.phone || req.body.phone || null,
            email: req.query.email || req.body.email || null,
            name: req.query.name || req.body.name || null,
        },
    );

    sendSuccess(res, {
        statusCode: 201,
        message: 'Feedback submitted',
        data: feedback,
    });
});

import * as surveyService from './survey.service.js';
import { sendSuccess } from '../../utils/response.js';
import { parsePagination, buildMeta } from '../../utils/pagination.js';
import catchAsync from '../../utils/catchAsync.js';

export const listSurveys = catchAsync(async (req, res) => {
    const { page, limit, offset } = parsePagination(req.query);
    const { rows, total } = await surveyService.listSurveys(req.user.clinic_id, { limit, offset });

    sendSuccess(res, {
        data: rows,
        meta: buildMeta(page, limit, total),
    });
});

export const createSurvey = catchAsync(async (req, res) => {
    const survey = await surveyService.createSurvey(req.user.clinic_id, req.body);

    sendSuccess(res, { statusCode: 201, message: 'Survey created', data: survey });
});

export const updateSurvey = catchAsync(async (req, res) => {
    const survey = await surveyService.updateSurvey(req.params.id, req.user.clinic_id, req.body);

    sendSuccess(res, { message: 'Survey updated', data: survey });
});

export const deleteSurvey = catchAsync(async (req, res) => {
    await surveyService.deleteSurvey(req.params.id, req.user.clinic_id);

    res.status(204).end();
});

export const getSurvey = catchAsync(async (req, res) => {
    const survey = await surveyService.getSurvey(req.params.id, req.user.clinic_id);

    sendSuccess(res, { data: survey });
});

export const dispatchSurvey = catchAsync(async (req, res) => {
    await surveyService.dispatchSurveyToPatient(req.params.id, req.user.clinic_id, req.body, req.user);

    sendSuccess(res, { message: 'Survey dispatched successfully' });
});

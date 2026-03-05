import * as aiService from './ai-insights.service.js';
import { sendSuccess } from '../../utils/response.js';
import catchAsync from '../../utils/catchAsync.js';

/**
 * GET /ai-insights/dashboard — AI overview for clinic
 */
export const getDashboard = catchAsync(async (req, res) => {
    const data = await aiService.getDashboard(req.user.clinic_id, req.user);
    sendSuccess(res, { data });
});

/**
 * GET /ai-insights/alerts — List alerts for clinic
 */
export const getAlerts = catchAsync(async (req, res) => {
    const { page = 1, limit = 20, status, severity } = req.query;
    const result = await aiService.getAlerts(
        req.user.clinic_id,
        {
            page: parseInt(page, 10),
            limit: parseInt(limit, 10),
            status,
            severity,
        },
        req.user,
    );
    sendSuccess(res, {
        data: result.data,
        meta: { total: result.total, page: parseInt(page, 10), limit: parseInt(limit, 10) },
    });
});

/**
 * GET /ai-insights/alerts/:id — Alert detail
 */
export const getAlertDetail = catchAsync(async (req, res) => {
    const data = await aiService.getAlertDetail(req.params.id, req.user.clinic_id);
    sendSuccess(res, { data });
});

/**
 * PATCH /ai-insights/alerts/:id/status — Update alert status
 */
export const updateAlertStatus = catchAsync(async (req, res) => {
    const data = await aiService.updateAlertStatus(
        req.params.id,
        req.user.clinic_id,
        req.body.status,
        req.user.id,
    );
    sendSuccess(res, { message: 'Alert status updated', data });
});

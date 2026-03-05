import * as reportService from './report.service.js';
import * as dashboardService from './dashboard.service.js';
import { sendSuccess } from '../../utils/response.js';
import catchAsync from '../../utils/catchAsync.js';

export const getDoctorReport = catchAsync(async (req, res) => {
    const report = await reportService.getDoctorReport(req.params.id, req.user);

    sendSuccess(res, { data: report });
});

export const getClinicDashboard = catchAsync(async (req, res) => {
    const data = await dashboardService.getDashboardData(req.user.clinic_id, req.user);

    sendSuccess(res, { data });
});

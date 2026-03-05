import * as clinicService from './clinic.service.js';
import { sendSuccess } from '../../utils/response.js';
import catchAsync from '../../utils/catchAsync.js';

export const getMyClinic = catchAsync(async (req, res) => {
    const clinic = await clinicService.getMyClinic(req.user.clinic_id);

    sendSuccess(res, { data: clinic });
});

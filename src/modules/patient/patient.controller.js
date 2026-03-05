import * as patientService from './patient.service.js';
import { sendSuccess } from '../../utils/response.js';
import { parsePagination, buildMeta } from '../../utils/pagination.js';
import catchAsync from '../../utils/catchAsync.js';

export const listPatients = catchAsync(async (req, res) => {
    const { page, limit, offset } = parsePagination(req.query);
    const search = req.query.search || '';

    const { rows, total } = await patientService.listPatients(req.user.clinic_id, {
        limit,
        offset,
        search,
    }, req.user);

    sendSuccess(res, {
        data: rows,
        meta: buildMeta(page, limit, total),
    });
});

export const getPatient = catchAsync(async (req, res) => {
    const patient = await patientService.getPatient(req.params.id, req.user);

    sendSuccess(res, { data: patient });
});

export const getPatientJourney = catchAsync(async (req, res) => {
    const journey = await patientService.getPatientJourney(req.params.id, req.user);

    sendSuccess(res, { data: journey });
});

export const createPatient = catchAsync(async (req, res) => {
    const patient = await patientService.createPatient(req.user.clinic_id, req.body, req.user);

    sendSuccess(res, { statusCode: 201, message: 'Patient created', data: patient });
});

export const updatePatient = catchAsync(async (req, res) => {
    const patient = await patientService.updatePatient(req.params.id, req.body, req.user);

    sendSuccess(res, { message: 'Patient updated', data: patient });
});

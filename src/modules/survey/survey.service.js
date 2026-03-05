import { AppError } from '../../utils/AppError.js';
import * as surveyRepo from './survey.repository.js';
import * as clinicRepo from '../clinic/clinic.repository.js';
import * as patientRepo from '../patient/patient.repository.js';
import { dispatchSurveyNotification } from '../../jobs/producers/notification.producer.js';
import logger from '../../utils/logger.js';
import config from '../../config/index.js';

export const listSurveys = async (clinicId, paginationOpts) => {
    return surveyRepo.findByClinicId(clinicId, paginationOpts);
};

export const createSurvey = async (clinicId, { title, description, questions, thankYouMessage }) => {
    return surveyRepo.create({ clinicId, title, description, questions, thankYouMessage });
};

export const updateSurvey = async (id, clinicId, fields) => {
    const survey = await surveyRepo.updateById(id, clinicId, fields);
    if (!survey) {
        throw new AppError('Survey not found', 404);
    }
    return survey;
};

export const deleteSurvey = async (id, clinicId) => {
    const deleted = await surveyRepo.softDelete(id, clinicId);
    if (!deleted) {
        throw new AppError('Survey not found', 404);
    }
};

export const getSurvey = async (id, clinicId) => {
    const survey = await surveyRepo.findByIdAndClinic(id, clinicId);
    if (!survey) {
        throw new AppError('Survey not found', 404);
    }
    return survey;
};

export const getPublicSurvey = async (id) => {
    const survey = await surveyRepo.findActiveById(id);
    if (!survey) {
        throw new AppError('Survey not found or inactive', 404);
    }
    return survey;
};

/**
 * Dispatch survey notification to a patient.
 */
export const dispatchSurveyToPatient = async (surveyId, clinicId, { patientId, channels }, currentUser) => {
    // 1. Verify survey belongs to clinic
    const survey = await surveyRepo.findByIdAndClinic(surveyId, clinicId);
    if (!survey) {
        throw new AppError('Survey not found', 404);
    }

    // 2. Fetch patient and verify ownership
    const patient = await patientRepo.findById(patientId);
    if (!patient || patient.clinic_id !== clinicId) {
        throw new AppError('Patient not found', 404);
    }

    if (currentUser?.role === 'doctor' && patient.doctor_id !== currentUser.id) {
        throw new AppError('You can only dispatch surveys to your own patients', 403);
    }

    // 3. Fetch clinic for name
    const clinic = await clinicRepo.findByIdActive(clinicId);

    // 4. Construct survey link
    const surveyLink = `${config.frontendUrl}/feedback/${surveyId}`;

    // 5. Dispatch
    await dispatchSurveyNotification({
        surveyId,
        patientId,
        clinicId,
        clinicName: clinic.name,
        email: channels.includes('email') ? patient.email : null,
        phone: channels.includes('sms') ? patient.phone : null,
        surveyLink,
    });

    logger.info(`[SurveyService] Survey ${surveyId} dispatched to patient ${patientId}`, { channels });
};

import { AppError } from '../../utils/AppError.js';
import * as feedbackRepo from './feedback.repository.js';
import * as surveyRepo from '../survey/survey.repository.js';
import * as clinicRepo from '../clinic/clinic.repository.js';
import { SUBSCRIPTION_STATUS } from '../../config/constants.js';
import { dispatchFeedbackAnalysis } from '../../jobs/producers/ai.producer.js';
import { dispatchChurnRecalculation } from '../../jobs/producers/churn.producer.js';
import * as patientService from '../patient/patient.service.js';
import * as patientRepo from '../patient/patient.repository.js';
import * as surveyResponseRepo from './survey-response.repository.js';
import logger from '../../utils/logger.js';

/**
 * Submit feedback for a survey (public endpoint).
 * Validates that the survey is active, the clinic is active, and subscription is current.
 * After creating feedback, dispatches an AI analysis job.
 */
export const submitFeedback = async (surveyId, data, metadata) => {
    // 1. Survey must exist and be active
    const survey = await surveyRepo.findActiveById(surveyId);
    if (!survey) {
        throw new AppError('Survey not found or inactive', 404);
    }

    // 2. Clinic must be active
    const clinic = await clinicRepo.findByIdActive(survey.clinic_id);
    if (!clinic || !clinic.is_active) {
        throw new AppError('Clinic is not active', 403);
    }

    // 3. Subscription must be active
    if (clinic.subscription_status !== SUBSCRIPTION_STATUS.ACTIVE) {
        throw new AppError('Clinic subscription is not active', 403);
    }

    // 4. Patient matching — find or create patient from metadata
    let patientId = null;
    let doctorId = null;

    if (metadata.phone || metadata.email) {
        try {
            const patient = await patientService.findOrCreateFromFeedback(clinic.id, {
                phone: metadata.phone,
                email: metadata.email,
                name: metadata.name,
            });
            patientId = patient.id;
            doctorId = patient.doctor_id; // Link feedback to the patient's doctor
        } catch (err) {
            // Non-critical — log but don't fail the feedback
            logger.error('[FeedbackService] Patient matching failed', { error: err.message });
        }
    }

    // 5. Create feedback
    const feedback = await feedbackRepo.create({
        surveyId,
        rating: data.rating,
        comment: data.comment,
        patientId,
        doctorId,
        submittedVia: metadata.channel || 'link',
        ipAddress: metadata.ipAddress,
    });

    // 6. Save granular responses if provided
    if (data.responses && data.responses.length > 0) {
        try {
            await surveyResponseRepo.createMany(feedback.id, data.responses);
            logger.info(`[FeedbackService] Saved ${data.responses.length} granular responses for feedback ${feedback.id}`);
        } catch (err) {
            logger.error('[FeedbackService] Failed to save granular responses', { error: err.message });
        }
    }

    // 6. Update patient visit stats + dispatch churn recalculation (if matched)
    if (patientId) {
        try {
            await patientRepo.updateVisitStats(patientId, data.rating);
        } catch (err) {
            logger.error('[FeedbackService] Patient visit stats update failed', { error: err.message });
        }
        try {
            await dispatchChurnRecalculation({ patientId, clinicId: clinic.id });
            logger.info(`[FeedbackService] Churn recalculation dispatched for patient ${patientId}`);
        } catch (err) {
            logger.error('[FeedbackService] Churn dispatch failed', { error: err.message });
        }
    }

    // 5. Dispatch AI analysis job (async, non-blocking)
    try {
        await dispatchFeedbackAnalysis({
            feedbackId: feedback.id,
            surveyId,
            clinicId: clinic.id,
            clinicName: clinic.name,
            rating: data.rating,
            comment: data.comment,
        });
        logger.info(`[FeedbackService] AI analysis dispatched for feedback ${feedback.id}`);
    } catch (err) {
        // Non-critical — log but don't fail the feedback submission
        logger.error('[FeedbackService] Failed to dispatch AI analysis', { error: err.message });
    }

    return feedback;
};


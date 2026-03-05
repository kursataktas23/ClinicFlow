import { AppError } from '../../utils/AppError.js';
import * as patientRepo from './patient.repository.js';
import logger from '../../utils/logger.js';

/**
 * List patients for a clinic with optional search.
 */
export const listPatients = async (clinicId, { limit, offset, search }, currentUser) => {
    let doctorId = null;

    // If user is a doctor, only show their own patients
    if (currentUser.role === 'doctor') {
        doctorId = currentUser.id;
    }

    return patientRepo.findByClinicId(clinicId, { limit, offset, search, doctorId });
};

/**
 * Get a single patient by ID. Enforces clinic scope.
 */
export const getPatient = async (patientId, currentUser) => {
    const patient = await patientRepo.findById(patientId);
    if (!patient) {
        throw new AppError('Patient not found', 404);
    }

    if (currentUser.role !== 'super_admin' && patient.clinic_id !== currentUser.clinic_id) {
        throw new AppError('Patient not found in your clinic', 404);
    }

    if (currentUser.role === 'doctor' && patient.doctor_id !== currentUser.id) {
        throw new AppError('Patient not assigned to you', 403);
    }

    return patient;
};

/**
 * Get a patient's journey — profile + all feedbacks timeline.
 */
export const getPatientJourney = async (patientId, currentUser) => {
    const patient = await getPatient(patientId, currentUser);
    const feedbacks = await patientRepo.getJourneyFeedbacks(patientId);
    const latestChurn = await patientRepo.getLatestChurnAnalysis(patientId);

    return {
        patient,
        feedbacks,
        churn: latestChurn ? {
            score: latestChurn.event_data?.score,
            riskLevel: latestChurn.event_data?.riskLevel,
            factors: latestChurn.event_data?.factors || [],
            recommendedAction: latestChurn.event_data?.recommendedAction,
            method: latestChurn.event_data?.method,
            analyzedAt: latestChurn.created_at,
        } : null,
        stats: {
            total_feedbacks: feedbacks.length,
            average_rating: feedbacks.length > 0
                ? parseFloat((feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length).toFixed(2))
                : null,
            first_feedback: feedbacks.length > 0 ? feedbacks[feedbacks.length - 1].created_at : null,
            last_feedback: feedbacks.length > 0 ? feedbacks[0].created_at : null,
        },
    };
};

/**
 * Create a new patient manually.
 */
export const createPatient = async (clinicId, data, currentUser) => {
    // Check for duplicates
    if (data.phone) {
        const existing = await patientRepo.findByPhone(clinicId, data.phone);
        if (existing) {
            throw new AppError('A patient with this phone number already exists', 409);
        }
    }
    if (data.email) {
        const existing = await patientRepo.findByEmail(clinicId, data.email);
        if (existing) {
            throw new AppError('A patient with this email already exists', 409);
        }
    }

    // Link to creator if they are a doctor
    const doctorId = currentUser?.role === 'doctor' ? currentUser.id : data.doctor_id;

    return patientRepo.create({
        clinicId,
        phone: data.phone,
        email: data.email,
        fullName: data.full_name,
        doctorId,
    });
};

/**
 * Update patient details.
 */
export const updatePatient = async (patientId, data, currentUser) => {
    const patient = await getPatient(patientId, currentUser);

    const fields = {};
    if (data.phone !== undefined) fields.phone = data.phone;
    if (data.email !== undefined) fields.email = data.email ? data.email.toLowerCase() : null;
    if (data.full_name !== undefined) fields.full_name = data.full_name;
    if (data.notes !== undefined) fields.notes = data.notes;
    if (data.tags !== undefined) fields.tags = data.tags;

    if (Object.keys(fields).length === 0) {
        return patient;
    }

    const updated = await patientRepo.update(patientId, fields);
    if (!updated) {
        throw new AppError('Patient not found', 404);
    }

    return updated;
};

/**
 * Find or create a patient from feedback metadata.
 * Used during feedback submission for automatic patient matching.
 */
export const findOrCreateFromFeedback = async (clinicId, { phone, email, name }) => {
    // Try to match by phone first (more reliable)
    if (phone) {
        const existing = await patientRepo.findByPhone(clinicId, phone);
        if (existing) {
            logger.info(`[PatientService] Matched patient by phone: ${existing.id}`);
            return existing;
        }
    }

    // Try to match by email
    if (email) {
        const existing = await patientRepo.findByEmail(clinicId, email);
        if (existing) {
            logger.info(`[PatientService] Matched patient by email: ${existing.id}`);
            return existing;
        }
    }

    // No match found — create new patient
    const patient = await patientRepo.create({
        clinicId,
        phone: phone || null,
        email: email || null,
        fullName: name || null,
    });

    logger.info(`[PatientService] Created new patient: ${patient.id}`);
    return patient;
};

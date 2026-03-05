import { AppError } from '../../utils/AppError.js';
import { ROLES } from '../../config/constants.js';
import { findUserById } from '../auth/auth.repository.js';
import * as reportRepo from './report.repository.js';
import { generateDoctorCoaching } from '../../infrastructure/ai/ai.service.js';
import logger from '../../utils/logger.js';

/**
 * Get doctor performance report.
 * Enforces that doctors can only view their own report.
 * Now includes AI-generated coaching insights.
 */
export const getDoctorReport = async (doctorId, currentUser) => {
    // Doctor can only see own report
    if (currentUser.role === ROLES.DOCTOR && currentUser.id !== doctorId) {
        throw new AppError('You can only view your own report', 403);
    }

    // Verify doctor exists and belongs to the same clinic
    const doctor = await findUserById(doctorId);
    if (!doctor) {
        throw new AppError('Doctor not found', 404);
    }

    if (currentUser.role !== ROLES.SUPER_ADMIN && doctor.clinic_id !== currentUser.clinic_id) {
        throw new AppError('Doctor not found in your clinic', 404);
    }

    logger.debug(`[ReportService] Fetching report for doctor ${doctorId} in clinic ${doctor.clinic_id}`);

    const [overall, trend30, distribution, monthlyTrend, recentFeedback] = await Promise.all([
        reportRepo.getDoctorOverallStats(doctor.clinic_id, doctorId),
        reportRepo.getDoctorTrend30Days(doctor.clinic_id, doctorId),
        reportRepo.getRatingDistribution(doctor.clinic_id, doctorId),
        reportRepo.getMonthlyTrend(doctor.clinic_id, doctorId),
        reportRepo.getRecentFeedbacks(doctor.clinic_id, doctorId),
    ]);

    logger.debug(`[ReportService] Overall stats for ${doctorId}:`, overall);

    const report = {
        doctor: { id: doctor.id, email: doctor.email },
        overall: {
            average_rating: overall.average_rating ? parseFloat(overall.average_rating) : null,
            total_feedback: overall.total_feedback || 0,
        },
        trend_30_days: {
            average_rating: trend30.average_rating ? parseFloat(trend30.average_rating) : null,
            feedback_count: trend30.feedback_count || 0,
        },
        rating_distribution: distribution,
        monthly_trend: monthlyTrend.map((m) => ({
            ...m,
            average_rating: parseFloat(m.average_rating),
        })),
        recent_feedback: recentFeedback,
        ai_coaching: null,
    };

    // Generate AI coaching insights (non-blocking, fail-safe)
    try {
        const coaching = await generateDoctorCoaching({
            doctorEmail: doctor.email,
            overallStats: report.overall,
            recentFeedbacks: recentFeedback,
            ratingDistribution: distribution,
        });
        report.ai_coaching = coaching;
    } catch (err) {
        logger.error('[ReportService] AI coaching generation failed', { error: err.message });
    }

    return report;
};


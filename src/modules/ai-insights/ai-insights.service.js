import { AppError } from '../../utils/AppError.js';
import * as aiRepo from './ai-insights.repository.js';

/**
 * Get AI dashboard overview for a clinic.
 */
export const getDashboard = async (clinicId, currentUser) => {
    const doctorId = currentUser.role === 'doctor' ? currentUser.id : null;

    const [stats, alertStats, atRiskFeedbacks] = await Promise.all([
        aiRepo.getAIDashboardStats(clinicId, doctorId),
        aiRepo.getAlertStats(clinicId, doctorId),
        aiRepo.getAtRiskFeedbacks(clinicId, 5, doctorId),
    ]);

    return {
        sentiment_overview: {
            total_analyzed: stats.total_analyzed || 0,
            positive: stats.positive_count || 0,
            neutral: stats.neutral_count || 0,
            negative: stats.negative_count || 0,
            critical: stats.critical_count || 0,
            at_risk: stats.at_risk_count || 0,
            avg_sentiment_score: stats.avg_sentiment_score ? parseFloat(stats.avg_sentiment_score) : null,
        },
        alerts: {
            total: alertStats.total || 0,
            open: alertStats.open_count || 0,
            acknowledged: alertStats.acknowledged_count || 0,
            resolved: alertStats.resolved_count || 0,
            critical: alertStats.critical_count || 0,
            high: alertStats.high_count || 0,
        },
        at_risk_feedbacks: atRiskFeedbacks,
    };
};

/**
 * Get alerts list for a clinic with pagination.
 */
export const getAlerts = async (clinicId, { page, limit, status, severity }, currentUser) => {
    const doctorId = currentUser.role === 'doctor' ? currentUser.id : null;
    return aiRepo.findByClinic(clinicId, { page, limit, status, severity, doctorId });
};

/**
 * Get a single alert detail.
 */
export const getAlertDetail = async (alertId, clinicId, currentUser) => {
    const alert = await aiRepo.findById(alertId);
    if (!alert) {
        throw new AppError('Alert not found', 404);
    }
    if (alert.clinic_id !== clinicId) {
        throw new AppError('Alert not found', 404);
    }

    // Security: Check doctor ownership
    if (currentUser.role === 'doctor' && alert.doctor_id !== currentUser.id) {
        throw new AppError('You do not have permission to view this alert', 403);
    }

    return alert;
};

/**
 * Update alert status (acknowledge, resolve, dismiss).
 */
export const updateAlertStatus = async (alertId, clinicId, status, currentUser) => {
    const alert = await aiRepo.findById(alertId);
    if (!alert) {
        throw new AppError('Alert not found', 404);
    }
    if (alert.clinic_id !== clinicId) {
        throw new AppError('Alert not found', 404);
    }

    // Security: Check doctor ownership
    if (currentUser.role === 'doctor' && alert.doctor_id !== currentUser.id) {
        throw new AppError('You do not have permission to update this alert', 403);
    }

    const validTransitions = {
        open: ['acknowledged', 'resolved', 'dismissed'],
        acknowledged: ['resolved', 'dismissed'],
        resolved: [],
        dismissed: [],
    };

    if (!validTransitions[alert.status]?.includes(status)) {
        throw new AppError(`Cannot transition from '${alert.status}' to '${status}'`, 400);
    }

    return aiRepo.updateStatus(alertId, status, currentUser.id);
};

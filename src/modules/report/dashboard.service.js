import * as dashboardRepo from './dashboard.repository.js';
import logger from '../../utils/logger.js';

/**
 * Dashboard Service — Calculates Clinic Health Score and aggregates dashboard data.
 */

/**
 * Calculate Clinic Health Score (0-100) based on multiple factors.
 * Formula:
 *   - Rating Component (40%): (overall_avg / 5) * 100
 *   - Trend Component (20%): bonus/penalty based on 30-day trend vs previous
 *   - Sentiment Component (20%): weighted by positive/negative ratio
 *   - Churn Component (20%): inverse of average churn risk
 */
const calculateHealthScore = (healthData, sentimentData, churnData) => {
    // Rating component (40%)
    const avgRating = parseFloat(healthData.overall_avg) || 3;
    const ratingScore = (avgRating / 5) * 100;

    // Trend component (20%) — compare 30-day avg to previous 30 days
    const avg30d = parseFloat(healthData.avg_30d) || avgRating;
    const avgPrev30d = parseFloat(healthData.avg_prev_30d) || avgRating;
    const trendDelta = avg30d - avgPrev30d;
    const trendScore = Math.max(0, Math.min(100, 50 + trendDelta * 25));

    // Sentiment component (20%)
    const sentTotal = (sentimentData.positive || 0) + (sentimentData.neutral || 0) +
        (sentimentData.negative || 0) + (sentimentData.critical || 0);
    let sentimentScore = 50;
    if (sentTotal > 0) {
        const positiveRatio = sentimentData.positive / sentTotal;
        const negRatio = (sentimentData.negative + sentimentData.critical) / sentTotal;
        sentimentScore = Math.max(0, Math.min(100, positiveRatio * 100 - negRatio * 50));
    }

    // Churn component (20%) — inverse of average churn
    const avgChurn = parseFloat(churnData.avg_churn_score) || 0;
    const churnScore = (1 - avgChurn) * 100;

    // Weighted total
    const total = Math.round(
        ratingScore * 0.4 +
        trendScore * 0.2 +
        sentimentScore * 0.2 +
        churnScore * 0.2
    );

    return {
        score: Math.max(0, Math.min(100, total)),
        components: {
            rating: Math.round(ratingScore),
            trend: Math.round(trendScore),
            sentiment: Math.round(sentimentScore),
            retention: Math.round(churnScore),
        },
    };
};

/**
 * Get full dashboard data for a clinic.
 */
export const getDashboardData = async (clinicId, currentUser) => {
    let doctorId = null;
    if (currentUser?.role === 'doctor') {
        doctorId = currentUser.id;
    }

    const [healthData, heatmap, churnOverview, recentFeedbacks, sentimentDist, pendingActions] =
        await Promise.all([
            dashboardRepo.getHealthScoreData(clinicId, doctorId),
            dashboardRepo.getFeedbackHeatmap(clinicId, doctorId),
            dashboardRepo.getChurnOverview(clinicId, doctorId),
            dashboardRepo.getRecentFeedbackStream(clinicId, 8, doctorId),
            dashboardRepo.getSentimentDistribution(clinicId, doctorId),
            dashboardRepo.getPendingActions(clinicId, 5, doctorId),
        ]);

    const healthScore = calculateHealthScore(healthData, sentimentDist, churnOverview);

    return {
        health_score: healthScore,
        stats: {
            total_feedbacks: healthData.total_feedbacks || 0,
            overall_avg_rating: parseFloat(healthData.overall_avg) || null,
            avg_30d_rating: parseFloat(healthData.avg_30d) || null,
            total_patients: churnOverview.total || 0,
        },
        sentiment: sentimentDist,
        churn_overview: churnOverview,
        heatmap,
        question_breakdown: await dashboardRepo.getQuestionBreakdown(clinicId, doctorId),
        recent_feedbacks: recentFeedbacks,
        pending_actions: pendingActions,
    };
};

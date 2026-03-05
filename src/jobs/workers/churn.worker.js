import { Worker } from 'bullmq';
import { redisConnection } from '../../infrastructure/redis/redis.connection.js';
import { calculateChurnRisk } from '../../infrastructure/ai/ai.service.js';
import { query } from '../../infrastructure/db/connection.js';
import * as patientRepo from '../../modules/patient/patient.repository.js';
import logger from '../../utils/logger.js';

/**
 * Churn Analysis Worker — processes churn risk recalculation jobs.
 */
const worker = new Worker(
    'churn-analysis',
    async (job) => {
        if (job.name === 'recalculate-patient') {
            await recalculatePatientChurn(job.data);
        } else if (job.name === 'batch-recalculate') {
            await batchRecalculateClinic(job.data);
        }
    },
    {
        connection: redisConnection,
        concurrency: 2,
    },
);

/**
 * Recalculate churn risk for a single patient.
 */
async function recalculatePatientChurn({ patientId, clinicId }) {
    logger.info(`[ChurnWorker] Recalculating churn for patient ${patientId}`);

    const patient = await patientRepo.findById(patientId);
    if (!patient) {
        logger.warn(`[ChurnWorker] Patient ${patientId} not found, skipping`);
        return;
    }

    // Get patient's feedback history
    const feedbacks = await patientRepo.getJourneyFeedbacks(patientId, 20);

    if (feedbacks.length < 2) {
        // Not enough data for meaningful prediction
        logger.info(`[ChurnWorker] Patient ${patientId} has < 2 feedbacks, skipping AI analysis`);
        return;
    }

    // Calculate days since last visit
    const lastVisit = new Date(patient.last_visit_at);
    const daysSinceLastVisit = Math.floor((Date.now() - lastVisit.getTime()) / (1000 * 60 * 60 * 24));

    // Extract rating history and sentiment trajectory
    const ratingHistory = feedbacks.map(f => f.rating);
    const sentimentHistory = feedbacks.map(f => f.sentiment).filter(Boolean);
    const feedbackSummaries = feedbacks
        .filter(f => f.ai_summary)
        .slice(0, 5)
        .map(f => `Puan: ${f.rating}/5 — ${f.ai_summary}`);

    // Call Gemini for churn prediction
    const result = await calculateChurnRisk({
        patientName: patient.full_name || 'Anonim',
        totalVisits: patient.total_visits,
        lastVisitDaysAgo: daysSinceLastVisit,
        ratingHistory,
        sentimentHistory,
        feedbackSummaries,
        currentAvgRating: patient.lifetime_avg_rating,
    });

    if (!result) {
        logger.warn(`[ChurnWorker] AI returned null for patient ${patientId}, using heuristic`);
        // Fallback heuristic
        const avgRating = patient.lifetime_avg_rating || 3;
        const heuristicScore = Math.min(1, Math.max(0,
            (1 - avgRating / 5) * 0.4 +
            Math.min(daysSinceLastVisit / 180, 1) * 0.3 +
            (ratingHistory[0] < ratingHistory[ratingHistory.length - 1] ? 0.3 : 0)
        ));
        await patientRepo.updateChurnScore(patientId, parseFloat(heuristicScore.toFixed(3)));
        await recordJourneyEvent(patientId, clinicId, 'churn_calculated', {
            score: heuristicScore, method: 'heuristic',
        });
        return;
    }

    // Update patient churn score
    const score = typeof result.churnScore === 'number'
        ? Math.min(1, Math.max(0, result.churnScore))
        : 0;

    await patientRepo.updateChurnScore(patientId, parseFloat(score.toFixed(3)));

    // Record journey event
    await recordJourneyEvent(patientId, clinicId, 'churn_calculated', {
        score,
        riskLevel: result.riskLevel,
        factors: result.factors,
        recommendedAction: result.recommendedAction,
        method: 'ai',
    });

    // If high risk, create an alert
    if (score >= 0.7) {
        await createChurnAlert(patientId, clinicId, patient, result);
    }

    logger.info(`[ChurnWorker] Patient ${patientId} churn score: ${score} (${result.riskLevel})`);
}

/**
 * Batch recalculate churn for all patients in a clinic.
 */
async function batchRecalculateClinic({ clinicId }) {
    logger.info(`[ChurnWorker] Batch churn recalculation for clinic ${clinicId}`);

    const { rows: patients } = await query(
        `SELECT id FROM patients
         WHERE clinic_id = $1 AND total_visits >= 2
         ORDER BY last_visit_at DESC
         LIMIT 500`,
        [clinicId],
    );

    let processed = 0;
    for (const patient of patients) {
        try {
            await recalculatePatientChurn({ patientId: patient.id, clinicId });
            processed++;
        } catch (err) {
            logger.error(`[ChurnWorker] Failed for patient ${patient.id}`, { error: err.message });
        }
    }

    logger.info(`[ChurnWorker] Batch complete: ${processed}/${patients.length} patients processed`);
}

/**
 * Record a journey event for a patient.
 */
async function recordJourneyEvent(patientId, clinicId, eventType, eventData) {
    await query(
        `INSERT INTO patient_journey_events (patient_id, clinic_id, event_type, event_data)
         VALUES ($1, $2, $3, $4)`,
        [patientId, clinicId, eventType, JSON.stringify(eventData)],
    );
}

/**
 * Create an AI alert for high-churn-risk patient.
 */
async function createChurnAlert(patientId, clinicId, patient, result) {
    const title = `🔴 Yüksek Kayıp Riski: ${patient.full_name || patient.phone || patient.email || 'Anonim Hasta'}`;
    const description = result.factors?.join(', ') || 'Hasta kaybı riski yüksek olarak değerlendirildi.';

    // Get most recent feedback for this patient
    const { rows: recentFb } = await query(
        `SELECT id FROM feedbacks WHERE patient_id = $1 ORDER BY created_at DESC LIMIT 1`,
        [patientId],
    );

    if (recentFb.length === 0) return;

    await query(
        `INSERT INTO ai_alerts (clinic_id, feedback_id, severity, title, description, suggested_action)
         VALUES ($1, $2, 'high', $3, $4, $5)`,
        [clinicId, recentFb[0].id, title, description, result.recommendedAction || null],
    );

    // Record journey event
    await recordJourneyEvent(patientId, clinicId, 'churn_alert', {
        score: result.churnScore,
        riskLevel: result.riskLevel,
    });

    logger.warn(`[ChurnWorker] 🚨 High churn alert created for patient ${patientId}`);
}

worker.on('completed', (job) => {
    logger.info(`[ChurnWorker] Job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
    logger.error(`[ChurnWorker] Job ${job?.id} failed: ${err.message}`);
});

export default worker;

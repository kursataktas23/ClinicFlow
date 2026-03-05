import { Worker } from 'bullmq';
import { redisConnection } from '../../infrastructure/redis/redis.connection.js';
import { analyzeFeedback } from '../../infrastructure/ai/ai.service.js';
import { query } from '../../infrastructure/db/connection.js';
import { dispatchAlertNotification } from './alert.handler.js';
import logger from '../../utils/logger.js';

const worker = new Worker(
    'ai-analysis',
    async (job) => {
        const { feedbackId, surveyId, clinicId, clinicName, rating, comment } = job.data;

        logger.info(`[AIWorker] Processing feedback ${feedbackId} (job ${job.id})`);

        // 0. Fetch granular responses for richer context
        const { rows: responses } = await query(
            'SELECT question_text, question_type, answer_value, answer_text FROM survey_responses WHERE feedback_id = $1',
            [feedbackId]
        );

        // 1. Run AI analysis
        const analysis = await analyzeFeedback({
            id: feedbackId,
            rating,
            comment,
            clinic_name: clinicName,
            responses,
        });

        // 2. Update feedback row with AI results
        await query(
            `UPDATE feedbacks SET
                sentiment = $1,
                sentiment_score = $2,
                ai_tags = $3,
                ai_summary = $4,
                ai_suggested_response = $5,
                ai_analyzed_at = NOW(),
                is_at_risk = $6
             WHERE id = $7`,
            [
                analysis.sentiment,
                analysis.sentimentScore,
                analysis.tags,
                analysis.summary,
                analysis.suggestedResponse,
                analysis.isAtRisk,
                feedbackId,
            ],
        );

        // 3. If at-risk, create an alert and notify clinic admin
        if (analysis.isAtRisk) {
            logger.warn(`[AIWorker] 🚨 At-risk feedback detected: ${feedbackId}`);

            await dispatchAlertNotification({
                clinicId,
                clinicName,
                feedbackId,
                rating,
                comment,
                sentiment: analysis.sentiment,
                summary: analysis.summary,
                suggestedResponse: analysis.suggestedResponse,
                tags: analysis.tags,
            });
        }

        return { sentiment: analysis.sentiment, isAtRisk: analysis.isAtRisk };
    },
    {
        connection: redisConnection,
        concurrency: 3,
    },
);

worker.on('completed', (job, result) => {
    logger.info(`[AIWorker] Job ${job.id} completed — sentiment: ${result.sentiment}, atRisk: ${result.isAtRisk}`);
});

worker.on('failed', (job, err) => {
    logger.error(`[AIWorker] Job ${job?.id} failed: ${err.message}`);
});

export default worker;

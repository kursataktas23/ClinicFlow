import { aiQueue } from '../queues/ai.queue.js';

/**
 * Dispatch an AI feedback analysis job.
 * Uses feedbackId as jobId for idempotency.
 */
export const dispatchFeedbackAnalysis = async (payload) => {
    const { feedbackId } = payload;
    await aiQueue.add('analyze-feedback', payload, {
        jobId: `ai-feedback-${feedbackId}`,
    });
};

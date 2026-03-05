import { query } from '../../infrastructure/db/connection.js';

/**
 * Save multiple question responses in a single transaction pattern
 * @param {string} feedbackId 
 * @param {Array} responses - Array of { questionIndex, questionText, questionType, answerValue, answerText }
 */
export const createMany = async (feedbackId, responses) => {
    if (!responses || responses.length === 0) return [];

    const values = [];
    const placeholders = [];
    let idx = 1;

    responses.forEach((resp) => {
        placeholders.push(`($${idx}, $${idx + 1}, $${idx + 2}, $${idx + 3}, $${idx + 4}, $${idx + 5})`);
        values.push(
            feedbackId,
            resp.questionIndex,
            resp.questionText,
            resp.questionType,
            resp.answerValue,
            resp.answerText,
        );
        idx += 6;
    });

    const { rows } = await query(
        `INSERT INTO survey_responses 
         (feedback_id, question_index, question_text, question_type, answer_value, answer_text)
         VALUES ${placeholders.join(', ')}
         RETURNING id`,
        values,
    );

    return rows;
};

export const findByFeedbackId = async (feedbackId) => {
    const { rows } = await query(
        `SELECT question_index, question_text, question_type, answer_value, answer_text
         FROM survey_responses
         WHERE feedback_id = $1
         ORDER BY question_index ASC`,
        [feedbackId],
    );
    return rows;
};

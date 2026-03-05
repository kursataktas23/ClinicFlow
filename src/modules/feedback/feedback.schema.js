import { z } from 'zod';

export const submitFeedbackSchema = z.object({
    rating: z.number().int().min(1, 'Rating must be between 1 and 5').max(5),
    comment: z.string().max(1000).optional(),
    phone: z.string().max(20).optional().nullable(),
    email: z.string().email().optional().nullable(),
    name: z.string().max(100).optional().nullable(),
    responses: z.array(z.object({
        questionIndex: z.number().int(),
        questionText: z.string(),
        questionType: z.string(),
        answerValue: z.string().nullable(),
        answerText: z.string().nullable(),
    })).optional(),
});

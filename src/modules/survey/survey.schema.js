import { z } from 'zod';

const questionSchema = z.object({
    id: z.string().optional(),
    type: z.enum(['rating', 'nps', 'multiple_choice', 'open_text', 'yes_no']),
    text: z.string().min(1),
    required: z.boolean().default(false),
    options: z.array(z.string()).optional(),
    min: z.number().optional(),
    max: z.number().optional(),
});

export const createSurveySchema = z.object({
    title: z.string().min(3, 'Title must be at least 3 characters').max(255),
    description: z.string().optional(),
    thank_you_message: z.string().optional(),
    questions: z.array(questionSchema).optional(),
});

export const updateSurveySchema = z.object({
    title: z.string().min(3).max(255).optional(),
    is_active: z.boolean().optional(),
    description: z.string().optional(),
    thank_you_message: z.string().optional(),
    questions: z.array(questionSchema).optional(),
});

export const dispatchSurveySchema = z.object({
    patientId: z.string().uuid(),
    channels: z.array(z.enum(['email', 'sms'])).min(1, 'At least one channel must be selected'),
});

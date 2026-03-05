import { z } from 'zod';

export const createPatientSchema = z.object({
    phone: z
        .string()
        .min(7, 'Phone must be at least 7 characters')
        .max(20)
        .optional(),
    email: z.string().email('Invalid email').max(255).optional(),
    full_name: z.string().min(2, 'Name must be at least 2 characters').max(255).optional(),
    notes: z.string().max(2000).optional(),
}).refine((data) => data.phone || data.email, {
    message: 'At least one of phone or email is required',
});

export const updatePatientSchema = z.object({
    phone: z.string().min(7).max(20).optional(),
    email: z.string().email().max(255).optional(),
    full_name: z.string().min(2).max(255).optional(),
    notes: z.string().max(2000).optional(),
    tags: z.array(z.string()).max(10).optional(),
});

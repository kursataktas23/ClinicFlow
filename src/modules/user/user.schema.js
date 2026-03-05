import { z } from 'zod';

export const createUserSchema = z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    role: z.enum(['doctor'], { message: 'Only doctor role can be created' }),
});

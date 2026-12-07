import { z } from 'zod';

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/[0-9]/, 'Password must include at least one number');

export const registerSchema = z.object({
  email: z.string().email('Valid email address is required').toLowerCase().trim(),
  password: strongPasswordSchema,
  firstName: z.string().min(1, 'First name is required').max(60).trim(),
  lastName: z.string().min(1, 'Last name is required').max(60).trim(),
  organizationName: z.string().min(2).max(100).trim().optional(),
  invitationToken: z.string().min(10).optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Valid email address is required').toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(10).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Valid email address is required').toLowerCase().trim(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Valid reset token is required'),
  password: strongPasswordSchema,
});

export const verifyEmailSchema = z.object({
  token: z.string().min(10, 'Valid verification token is required'),
});

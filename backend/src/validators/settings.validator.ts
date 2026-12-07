import { ThemePreference } from '@prisma/client';
import { z } from 'zod';

export const updateProfileSchema = z.object({
  firstName: z.string().min(1).max(60).trim().optional(),
  lastName: z.string().min(1).max(60).trim().optional(),
  jobTitle: z.string().max(100).trim().optional().nullable(),
  bio: z.string().max(500).trim().optional().nullable(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
    .regex(/[a-z]/, 'Password must include at least one lowercase letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
});

export const updatePreferencesSchema = z.object({
  theme: z.nativeEnum(ThemePreference).optional(),
  emailNotifications: z.boolean().optional(),
  inAppNotifications: z.boolean().optional(),
  deadlineReminders: z.boolean().optional(),
  mentionAlerts: z.boolean().optional(),
  compactMode: z.boolean().optional(),
  twoFactorHintEnabled: z.boolean().optional(),
  defaultOrganizationId: z.string().uuid().optional().nullable(),
});

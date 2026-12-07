import { Role } from '@prisma/client';
import { z } from 'zod';

export const createOrganizationSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters').max(100).trim(),
  slug: z
    .string()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
    .optional(),
  description: z.string().max(500).optional(),
  industry: z.string().max(100).optional(),
  website: z.string().url('Invalid website URL').optional().or(z.literal('')),
  timezone: z.string().max(60).default('UTC'),
});

export const updateOrganizationSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  description: z.string().max(500).optional().nullable(),
  industry: z.string().max(100).optional().nullable(),
  website: z.string().url('Invalid website URL').optional().nullable().or(z.literal('')),
  timezone: z.string().max(60).optional(),
});

export const createDepartmentSchema = z.object({
  name: z.string().min(2).max(80).trim(),
  code: z
    .string()
    .min(2)
    .max(12)
    .regex(/^[A-Z0-9_-]+$/, 'Department code must be uppercase alphanumeric')
    .trim(),
  description: z.string().max(300).optional(),
});

export const updateDepartmentSchema = createDepartmentSchema.partial();

export const inviteMemberSchema = z.object({
  email: z.string().email('Valid email address is required').toLowerCase().trim(),
  role: z.nativeEnum(Role).default(Role.EMPLOYEE),
  departmentId: z.string().uuid().optional().nullable(),
});

export const updateMemberRoleSchema = z.object({
  role: z.nativeEnum(Role),
  departmentId: z.string().uuid().optional().nullable(),
});

export const acceptInvitationSchema = z.object({
  token: z.string().min(10),
});

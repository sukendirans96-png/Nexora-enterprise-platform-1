import { MilestoneStatus, Priority, ProjectStatus, Role } from '@prisma/client';
import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z.string().min(2, 'Project name is required').max(120).trim(),
  key: z
    .string()
    .min(2)
    .max(10)
    .regex(/^[A-Z0-9]+$/, 'Project key must be uppercase letters or numbers')
    .trim(),
  description: z.string().max(2000).optional(),
  status: z.nativeEnum(ProjectStatus).default(ProjectStatus.PLANNING),
  priority: z.nativeEnum(Priority).default(Priority.MEDIUM),
  departmentId: z.string().uuid().optional().nullable(),
  teamId: z.string().uuid().optional().nullable(),
  managerId: z.string().uuid().optional().nullable(),
  startDate: z.string().datetime().optional().nullable(),
  deadline: z.string().datetime().optional().nullable(),
  memberIds: z.array(z.string().uuid()).optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(2).max(120).trim().optional(),
  description: z.string().max(2000).optional().nullable(),
  status: z.nativeEnum(ProjectStatus).optional(),
  priority: z.nativeEnum(Priority).optional(),
  progress: z.coerce.number().int().min(0).max(100).optional(),
  departmentId: z.string().uuid().optional().nullable(),
  teamId: z.string().uuid().optional().nullable(),
  managerId: z.string().uuid().optional().nullable(),
  startDate: z.string().datetime().optional().nullable(),
  deadline: z.string().datetime().optional().nullable(),
});

export const addProjectMemberSchema = z.object({
  userId: z.string().uuid(),
  role: z.nativeEnum(Role).default(Role.EMPLOYEE),
});

export const createMilestoneSchema = z.object({
  title: z.string().min(2).max(140).trim(),
  description: z.string().max(600).optional(),
  status: z.nativeEnum(MilestoneStatus).default(MilestoneStatus.UPCOMING),
  dueDate: z.string().datetime(),
});

export const updateMilestoneSchema = createMilestoneSchema.partial();

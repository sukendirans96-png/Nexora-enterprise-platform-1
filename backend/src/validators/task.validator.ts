import { Priority, TaskStatus } from '@prisma/client';
import { z } from 'zod';

export const createTaskSchema = z.object({
  projectId: z.string().uuid(),
  milestoneId: z.string().uuid().optional().nullable(),
  assigneeId: z.string().uuid().optional().nullable(),
  title: z.string().min(2, 'Task title is required').max(180).trim(),
  description: z.string().max(5000).optional(),
  status: z.nativeEnum(TaskStatus).default(TaskStatus.TODO),
  priority: z.nativeEnum(Priority).default(Priority.MEDIUM),
  estimatedHours: z.coerce.number().min(0).max(1000).optional().nullable(),
  dueDate: z.string().datetime().optional().nullable(),
  tags: z.array(z.string().max(32)).max(10).optional(),
});

export const updateTaskSchema = z.object({
  milestoneId: z.string().uuid().optional().nullable(),
  assigneeId: z.string().uuid().optional().nullable(),
  title: z.string().min(2).max(180).trim().optional(),
  description: z.string().max(5000).optional().nullable(),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(Priority).optional(),
  position: z.coerce.number().int().min(0).optional(),
  estimatedHours: z.coerce.number().min(0).max(1000).optional().nullable(),
  dueDate: z.string().datetime().optional().nullable(),
  tags: z.array(z.string().max(32)).max(10).optional(),
});

export const moveTaskSchema = z.object({
  status: z.nativeEnum(TaskStatus),
  position: z.coerce.number().int().min(0),
});

export const taskFilterQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  projectId: z.string().uuid().optional(),
  assigneeId: z.string().uuid().optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(Priority).optional(),
  overdue: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  search: z.string().max(120).optional(),
  sortBy: z.enum(['createdAt', 'dueDate', 'priority', 'status', 'title', 'position']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export const createSubtaskSchema = z.object({
  title: z.string().min(1).max(160).trim(),
});

export const updateSubtaskSchema = z.object({
  title: z.string().min(1).max(160).trim().optional(),
  isCompleted: z.boolean().optional(),
});

export const addDependencySchema = z.object({
  dependsOnId: z.string().uuid(),
});

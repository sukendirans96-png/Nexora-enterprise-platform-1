import { z } from 'zod';

export const projectSummaryAiSchema = z.object({
  projectId: z.string().uuid(),
});

export const taskDescriptionAiSchema = z.object({
  title: z.string().min(3).max(180).trim(),
  projectId: z.string().uuid().optional(),
  context: z.string().max(1000).optional(),
});

export const discussionSummaryAiSchema = z.object({
  discussionId: z.string().uuid(),
});

export const taskPriorityAiSchema = z.object({
  title: z.string().min(3).max(180).trim(),
  description: z.string().max(3000).optional(),
  dueDate: z.string().optional(),
  projectId: z.string().uuid().optional(),
});

export const delayInsightsAiSchema = z.object({
  projectId: z.string().uuid().optional(),
});

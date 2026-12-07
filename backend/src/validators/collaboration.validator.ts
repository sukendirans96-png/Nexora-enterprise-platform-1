import { z } from 'zod';

export const createTeamSchema = z.object({
  name: z.string().min(2).max(80).trim(),
  description: z.string().max(500).optional(),
  departmentId: z.string().uuid().optional().nullable(),
});

export const updateTeamSchema = createTeamSchema.partial();

export const addTeamMemberSchema = z.object({
  userId: z.string().uuid(),
  isLead: z.boolean().default(false),
});

export const createDiscussionSchema = z.object({
  title: z.string().min(2).max(160).trim(),
  content: z.string().min(2).max(5000).trim(),
  projectId: z.string().uuid().optional().nullable(),
  teamId: z.string().uuid().optional().nullable(),
  isPinned: z.boolean().default(false),
});

export const createCommentSchema = z.object({
  content: z.string().min(1, 'Comment cannot be empty').max(3000).trim(),
});

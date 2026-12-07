import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';

export interface CreateActivityInput {
  organizationId: string;
  actorId?: string | null;
  projectId?: string | null;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string;
}

export const activityRepository = {
  create(input: CreateActivityInput) {
    return prisma.activityLog.create({
      data: {
        organizationId: input.organizationId,
        actorId: input.actorId ?? null,
        projectId: input.projectId ?? null,
        entityType: input.entityType,
        entityId: input.entityId,
        action: input.action,
        summary: input.summary,
        metadata: input.metadata,
        ipAddress: input.ipAddress,
      },
    });
  },

  listRecent(organizationId: string, limit = 20, projectId?: string) {
    return prisma.activityLog.findMany({
      where: {
        organizationId,
        ...(projectId ? { projectId } : {}),
      },
      include: {
        actor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
            email: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
            key: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  },
};

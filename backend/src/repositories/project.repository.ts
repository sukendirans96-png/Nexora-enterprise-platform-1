import { Prisma, ProjectStatus } from '@prisma/client';
import { prisma } from '../config/database';

export const projectRepository = {
  async list(
    organizationId: string,
    filters: { status?: ProjectStatus; search?: string; skip: number; take: number }
  ) {
    const where: Prisma.ProjectWhereInput = {
      organizationId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.search
        ? {
            OR: [
              { name: { contains: filters.search, mode: 'insensitive' } },
              { key: { contains: filters.search, mode: 'insensitive' } },
              { description: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.project.findMany({
        where,
        include: {
          manager: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } },
          department: { select: { id: true, name: true, code: true } },
          team: { select: { id: true, name: true } },
          _count: { select: { tasks: true, members: true, milestones: true } },
        },
        orderBy: [{ updatedAt: 'desc' }],
        skip: filters.skip,
        take: filters.take,
      }),
      prisma.project.count({ where }),
    ]);

    return { items, total };
  },

  findById(organizationId: string, projectId: string) {
    return prisma.project.findFirst({
      where: { id: projectId, organizationId },
      include: {
        manager: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true, jobTitle: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        department: true,
        team: true,
        members: {
          include: {
            user: {
              select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true, jobTitle: true },
            },
          },
        },
        milestones: { orderBy: { dueDate: 'asc' } },
        _count: { select: { tasks: true, discussions: true } },
      },
    });
  },
};

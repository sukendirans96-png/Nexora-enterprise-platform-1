import { Priority, Prisma, TaskStatus } from '@prisma/client';
import { prisma } from '../config/database';

export interface TaskListFilters {
  organizationId: string;
  projectId?: string;
  assigneeId?: string;
  status?: TaskStatus;
  priority?: Priority;
  overdue?: boolean;
  search?: string;
  sortBy?: 'createdAt' | 'dueDate' | 'priority' | 'status' | 'title' | 'position';
  sortOrder?: 'asc' | 'desc';
  skip: number;
  take: number;
}

export const taskRepository = {
  async list(filters: TaskListFilters) {
    const now = new Date();
    const where: Prisma.TaskWhereInput = {
      organizationId: filters.organizationId,
      ...(filters.projectId ? { projectId: filters.projectId } : {}),
      ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.priority ? { priority: filters.priority } : {}),
      ...(filters.overdue
        ? {
            dueDate: { lt: now },
            status: { not: TaskStatus.COMPLETED },
          }
        : {}),
      ...(filters.search
        ? {
            OR: [
              { title: { contains: filters.search, mode: 'insensitive' } },
              { code: { contains: filters.search, mode: 'insensitive' } },
              { description: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.TaskOrderByWithRelationInput = {
      [filters.sortBy ?? 'createdAt']: filters.sortOrder ?? 'desc',
    };

    const [items, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: {
          project: { select: { id: true, name: true, key: true } },
          assignee: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } },
          milestone: { select: { id: true, title: true } },
          _count: { select: { subtasks: true, comments: true, attachments: true, blockedBy: true } },
        },
        orderBy: [orderBy, { position: 'asc' }],
        skip: filters.skip,
        take: filters.take,
      }),
      prisma.task.count({ where }),
    ]);

    return { items, total };
  },

  findById(organizationId: string, taskId: string) {
    return prisma.task.findFirst({
      where: { id: taskId, organizationId },
      include: {
        project: { select: { id: true, name: true, key: true, organizationId: true } },
        milestone: true,
        assignee: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true, jobTitle: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        subtasks: { orderBy: { position: 'asc' } },
        comments: {
          include: {
            author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        attachments: {
          include: {
            uploadedBy: { select: { id: true, firstName: true, lastName: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        blockedBy: {
          include: {
            dependsOn: { select: { id: true, code: true, title: true, status: true } },
          },
        },
        blocking: {
          include: {
            task: { select: { id: true, code: true, title: true, status: true } },
          },
        },
      },
    });
  },
};

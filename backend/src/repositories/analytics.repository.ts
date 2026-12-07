import { TaskStatus } from '@prisma/client';
import { prisma } from '../config/database';

export const analyticsRepository = {
  async getDashboardMetrics(organizationId: string) {
    const now = new Date();
    const next7Days = new Date(now.getTime() + 7 * 86400000);

    const [
      totalProjects,
      activeProjects,
      completedProjects,
      totalTasks,
      pendingTasks,
      completedTasks,
      overdueTasks,
      tasksByStatus,
      tasksByPriority,
      upcomingDeadlines,
      recentActivities,
      projects,
    ] = await Promise.all([
      prisma.project.count({ where: { organizationId } }),
      prisma.project.count({ where: { organizationId, status: 'ACTIVE' } }),
      prisma.project.count({ where: { organizationId, status: 'COMPLETED' } }),
      prisma.task.count({ where: { organizationId } }),
      prisma.task.count({ where: { organizationId, status: { not: TaskStatus.COMPLETED } } }),
      prisma.task.count({ where: { organizationId, status: TaskStatus.COMPLETED } }),
      prisma.task.count({
        where: {
          organizationId,
          status: { not: TaskStatus.COMPLETED },
          dueDate: { lt: now },
        },
      }),
      prisma.task.groupBy({
        by: ['status'],
        where: { organizationId },
        _count: { _all: true },
      }),
      prisma.task.groupBy({
        by: ['priority'],
        where: { organizationId },
        _count: { _all: true },
      }),
      prisma.task.findMany({
        where: {
          organizationId,
          status: { not: TaskStatus.COMPLETED },
          dueDate: { gte: now, lte: next7Days },
        },
        include: {
          project: { select: { id: true, name: true, key: true } },
          assignee: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        },
        orderBy: { dueDate: 'asc' },
        take: 8,
      }),
      prisma.activityLog.findMany({
        where: { organizationId },
        include: {
          actor: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
          project: { select: { id: true, name: true, key: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.project.findMany({
        where: { organizationId },
        include: {
          _count: { select: { tasks: true } },
          tasks: {
            select: { status: true, dueDate: true, completedAt: true },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);

    return {
      totalProjects,
      activeProjects,
      completedProjects,
      totalTasks,
      pendingTasks,
      completedTasks,
      overdueTasks,
      tasksByStatus,
      tasksByPriority,
      upcomingDeadlines,
      recentActivities,
      projects,
    };
  },
};

import { TaskStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { analyticsRepository } from '../repositories/analytics.repository';
import { generateCsv } from '../utils/csv';
import { buildAnalyticsPdfBuffer } from '../utils/pdf';

export const analyticsService = {
  async getDashboard(organizationId: string) {
    const raw = await analyticsRepository.getDashboardMetrics(organizationId);
    const completionRate =
      raw.totalTasks === 0 ? 0 : Math.round((raw.completedTasks / raw.totalTasks) * 100);

    // Build 7-day productivity trend from actual task creation/completion timestamps
    const today = new Date();
    const productivityChart: Array<{ date: string; completed: number; created: number }> = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today.getTime() - i * 86400000);
      const dayKey = d.toISOString().slice(0, 10);
      const start = new Date(`${dayKey}T00:00:00.000Z`);
      const end = new Date(`${dayKey}T23:59:59.999Z`);

      const [completedCount, createdCount] = await Promise.all([
        prisma.task.count({
          where: {
            organizationId,
            completedAt: { gte: start, lte: end },
          },
        }),
        prisma.task.count({
          where: {
            organizationId,
            createdAt: { gte: start, lte: end },
          },
        }),
      ]);

      productivityChart.push({
        date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        completed: completedCount,
        created: createdCount,
      });
    }

    const teamMembers = await prisma.organizationMember.findMany({
      where: { organizationId },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, avatarUrl: true, jobTitle: true },
        },
      },
    });

    const teamPerformance = await Promise.all(
      teamMembers.map(async (m) => {
        const [assigned, completed, overdue] = await Promise.all([
          prisma.task.count({ where: { organizationId, assigneeId: m.userId } }),
          prisma.task.count({
            where: { organizationId, assigneeId: m.userId, status: TaskStatus.COMPLETED },
          }),
          prisma.task.count({
            where: {
              organizationId,
              assigneeId: m.userId,
              status: { not: TaskStatus.COMPLETED },
              dueDate: { lt: today },
            },
          }),
        ]);

        return {
          userId: m.userId,
          name: `${m.user.firstName} ${m.user.lastName}`,
          role: m.role,
          jobTitle: m.user.jobTitle,
          avatarUrl: m.user.avatarUrl,
          assignedTasks: assigned,
          completedTasks: completed,
          overdueTasks: overdue,
          completionRate: assigned === 0 ? 0 : Math.round((completed / assigned) * 100),
        };
      })
    );

    return {
      kpis: {
        totalProjects: raw.totalProjects,
        activeProjects: raw.activeProjects,
        completedProjects: raw.completedProjects,
        totalTasks: raw.totalTasks,
        pendingTasks: raw.pendingTasks,
        completedTasks: raw.completedTasks,
        overdueTasks: raw.overdueTasks,
        completionRate,
      },
      tasksByStatus: raw.tasksByStatus.map((item) => ({
        status: item.status,
        count: item._count._all,
      })),
      tasksByPriority: raw.tasksByPriority.map((item) => ({
        priority: item.priority,
        count: item._count._all,
      })),
      productivityChart,
      teamPerformance,
      upcomingDeadlines: raw.upcomingDeadlines,
      recentActivities: raw.recentActivities,
      projectPerformance: raw.projects.map((p) => {
        const total = p.tasks.length;
        const done = p.tasks.filter((t) => t.status === TaskStatus.COMPLETED).length;
        const overdue = p.tasks.filter(
          (t) => t.status !== TaskStatus.COMPLETED && t.dueDate && t.dueDate < today
        ).length;
        return {
          id: p.id,
          key: p.key,
          name: p.name,
          status: p.status,
          priority: p.priority,
          progress: p.progress,
          totalTasks: total,
          completedTasks: done,
          overdueTasks: overdue,
          deadline: p.deadline,
        };
      }),
    };
  },

  async exportCsv(organizationId: string): Promise<string> {
    const tasks = await prisma.task.findMany({
      where: { organizationId },
      include: {
        project: { select: { key: true, name: true } },
        assignee: { select: { firstName: true, lastName: true, email: true } },
      },
      orderBy: [{ projectId: 'asc' }, { createdAt: 'desc' }],
    });

    const headers = [
      'Task Code',
      'Title',
      'Project Key',
      'Project Name',
      'Status',
      'Priority',
      'Assignee',
      'Estimated Hours',
      'Due Date',
      'Completed At',
    ];

    const rows = tasks.map((t) => [
      t.code,
      t.title,
      t.project.key,
      t.project.name,
      t.status,
      t.priority,
      t.assignee ? `${t.assignee.firstName} ${t.assignee.lastName}` : 'Unassigned',
      t.estimatedHours ?? '',
      t.dueDate ? t.dueDate.toISOString().slice(0, 10) : '',
      t.completedAt ? t.completedAt.toISOString().slice(0, 10) : '',
    ]);

    return generateCsv(headers, rows);
  },

  async exportPdf(organizationId: string): Promise<Buffer> {
    const [org, dashboard] = await Promise.all([
      prisma.organization.findUnique({ where: { id: organizationId } }),
      this.getDashboard(organizationId),
    ]);

    return buildAnalyticsPdfBuffer({
      organizationName: org?.name ?? 'NEXORA Organization',
      generatedAt: new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC',
      summary: dashboard.kpis,
      projectRows: dashboard.projectPerformance.map((p) => ({
        key: p.key,
        name: p.name,
        status: p.status,
        priority: p.priority,
        progress: p.progress,
        taskCount: p.totalTasks,
      })),
      workloadRows: dashboard.teamPerformance.map((m) => ({
        memberName: m.name,
        role: m.role,
        assignedTasks: m.assignedTasks,
        completedTasks: m.completedTasks,
        overdueTasks: m.overdueTasks,
      })),
    });
  },
};

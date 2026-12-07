import { NotificationType, Priority, TaskStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { activityRepository } from '../repositories/activity.repository';
import { TaskListFilters, taskRepository } from '../repositories/task.repository';
import { getSocketServer } from '../sockets';
import { AppError } from '../utils/AppError';
import { buildPaginationMeta, parsePagination } from '../utils/pagination';
import { extractMentions } from '../utils/response';
import { notificationService } from './notification.service';

async function recalculateProjectProgress(projectId: string): Promise<void> {
  const [total, completed] = await Promise.all([
    prisma.task.count({ where: { projectId } }),
    prisma.task.count({ where: { projectId, status: TaskStatus.COMPLETED } }),
  ]);
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
  await prisma.project.update({
    where: { id: projectId },
    data: { progress },
  });
}

export const taskService = {
  async list(
    organizationId: string,
    query: Omit<TaskListFilters, 'organizationId' | 'skip' | 'take'> & {
      page?: unknown;
      limit?: unknown;
    }
  ) {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const { items, total } = await taskRepository.list({
      ...query,
      organizationId,
      skip,
      take: limit,
    });
    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
    };
  },

  async getKanbanBoard(organizationId: string, projectId?: string) {
    const tasks = await prisma.task.findMany({
      where: {
        organizationId,
        ...(projectId ? { projectId } : {}),
      },
      include: {
        project: { select: { id: true, name: true, key: true } },
        assignee: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        _count: { select: { subtasks: true, comments: true, attachments: true } },
      },
      orderBy: [{ position: 'asc' }, { updatedAt: 'desc' }],
    });

    const columns: Record<TaskStatus, typeof tasks> = {
      BACKLOG: [],
      TODO: [],
      IN_PROGRESS: [],
      IN_REVIEW: [],
      COMPLETED: [],
    };

    for (const task of tasks) {
      columns[task.status].push(task);
    }

    return columns;
  },

  async getById(organizationId: string, taskId: string) {
    const task = await taskRepository.findById(organizationId, taskId);
    if (!task) {
      throw new AppError(404, 'NOT_FOUND', 'Task not found');
    }
    return task;
  },

  async create(
    organizationId: string,
    actorId: string,
    input: {
      projectId: string;
      milestoneId?: string | null;
      assigneeId?: string | null;
      title: string;
      description?: string;
      status: TaskStatus;
      priority: Priority;
      estimatedHours?: number | null;
      dueDate?: string | null;
      tags?: string[];
    }
  ) {
    const project = await prisma.project.findFirst({
      where: { id: input.projectId, organizationId },
    });
    if (!project) {
      throw new AppError(404, 'NOT_FOUND', 'Project not found in this organization');
    }

    if (input.assigneeId) {
      const member = await prisma.organizationMember.findUnique({
        where: { organizationId_userId: { organizationId, userId: input.assigneeId } },
      });
      if (!member) {
        throw new AppError(400, 'INVALID_ASSIGNEE', 'Assignee does not belong to this organization');
      }
    }

    const created = await prisma.$transaction(async (tx) => {
      const taskCount = await tx.task.count({ where: { projectId: project.id } });
      const code = `${project.key}-${101 + taskCount}`;
      const columnCount = await tx.task.count({
        where: { projectId: project.id, status: input.status },
      });

      return tx.task.create({
        data: {
          organizationId,
          projectId: project.id,
          milestoneId: input.milestoneId ?? null,
          assigneeId: input.assigneeId ?? null,
          createdById: actorId,
          code,
          title: input.title,
          description: input.description,
          status: input.status,
          priority: input.priority,
          position: columnCount,
          estimatedHours: input.estimatedHours ?? null,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
          completedAt: input.status === TaskStatus.COMPLETED ? new Date() : null,
          tags: input.tags ?? [],
        },
      });
    });

    await recalculateProjectProgress(project.id);

    await activityRepository.create({
      organizationId,
      actorId,
      projectId: project.id,
      entityType: 'TASK',
      entityId: created.id,
      action: 'TASK_CREATED',
      summary: `Created task ${created.code}: ${created.title}`,
    });

    if (created.assigneeId && created.assigneeId !== actorId) {
      await notificationService.notify({
        organizationId,
        userId: created.assigneeId,
        type: NotificationType.TASK_ASSIGNED,
        title: `Task Assigned: ${created.code}`,
        message: `You have been assigned to "${created.title}" in ${project.name}.`,
        link: '/tasks',
        metadata: { taskId: created.id },
      });
    }

    getSocketServer()?.to(`org:${organizationId}`).emit('task:changed', {
      organizationId,
      projectId: project.id,
      taskId: created.id,
      action: 'CREATED',
      actorId,
    });

    return taskRepository.findById(organizationId, created.id);
  },

  async update(
    organizationId: string,
    actorId: string,
    taskId: string,
    input: {
      milestoneId?: string | null;
      assigneeId?: string | null;
      title?: string;
      description?: string | null;
      status?: TaskStatus;
      priority?: Priority;
      position?: number;
      estimatedHours?: number | null;
      dueDate?: string | null;
      tags?: string[];
    }
  ) {
    const existing = await prisma.task.findFirst({
      where: { id: taskId, organizationId },
      include: { project: { select: { name: true } } },
    });
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Task not found');
    }

    const completedAt =
      input.status === TaskStatus.COMPLETED && existing.status !== TaskStatus.COMPLETED
        ? new Date()
        : input.status && input.status !== TaskStatus.COMPLETED
          ? null
          : existing.completedAt;

    const updated = await prisma.task.update({
      where: { id: taskId },
      data: {
        ...input,
        dueDate:
          input.dueDate === undefined ? undefined : input.dueDate ? new Date(input.dueDate) : null,
        completedAt,
      },
    });

    await recalculateProjectProgress(existing.projectId);

    await activityRepository.create({
      organizationId,
      actorId,
      projectId: existing.projectId,
      entityType: 'TASK',
      entityId: taskId,
      action: 'TASK_UPDATED',
      summary: `Updated ${updated.code} (${updated.status})`,
    });

    if (input.assigneeId && input.assigneeId !== existing.assigneeId && input.assigneeId !== actorId) {
      await notificationService.notify({
        organizationId,
        userId: input.assigneeId,
        type: NotificationType.TASK_ASSIGNED,
        title: `Task Assigned: ${updated.code}`,
        message: `You were assigned to "${updated.title}" in ${existing.project.name}.`,
        link: '/tasks',
        metadata: { taskId: updated.id },
      });
    }

    getSocketServer()?.to(`org:${organizationId}`).emit('task:changed', {
      organizationId,
      projectId: existing.projectId,
      taskId,
      action: 'UPDATED',
      actorId,
    });

    return taskRepository.findById(organizationId, taskId);
  },

  async moveKanbanTask(
    organizationId: string,
    actorId: string,
    taskId: string,
    status: TaskStatus,
    position: number
  ) {
    const task = await prisma.task.findFirst({
      where: { id: taskId, organizationId },
    });
    if (!task) {
      throw new AppError(404, 'NOT_FOUND', 'Task not found');
    }

    await prisma.$transaction(async (tx) => {
      const targetColumnTasks = await tx.task.findMany({
        where: {
          organizationId,
          projectId: task.projectId,
          status,
          id: { not: taskId },
        },
        orderBy: { position: 'asc' },
      });

      const clampedPos = Math.max(0, Math.min(position, targetColumnTasks.length));
      targetColumnTasks.splice(clampedPos, 0, task);

      await Promise.all(
        targetColumnTasks.map((t, index) =>
          tx.task.update({
            where: { id: t.id },
            data: {
              status: t.id === taskId ? status : t.status,
              position: index,
              completedAt:
                t.id === taskId
                  ? status === TaskStatus.COMPLETED
                    ? new Date()
                    : null
                  : t.completedAt,
            },
          })
        )
      );
    });

    await recalculateProjectProgress(task.projectId);

    await activityRepository.create({
      organizationId,
      actorId,
      projectId: task.projectId,
      entityType: 'TASK',
      entityId: taskId,
      action: 'TASK_MOVED',
      summary: `Moved ${task.code} to ${status}`,
    });

    getSocketServer()?.to(`org:${organizationId}`).emit('task:changed', {
      organizationId,
      projectId: task.projectId,
      taskId,
      action: 'MOVED',
      actorId,
    });

    return taskRepository.findById(organizationId, taskId);
  },

  async remove(organizationId: string, actorId: string, taskId: string) {
    const existing = await prisma.task.findFirst({
      where: { id: taskId, organizationId },
    });
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Task not found');
    }

    await prisma.task.delete({ where: { id: taskId } });
    await recalculateProjectProgress(existing.projectId);

    await activityRepository.create({
      organizationId,
      actorId,
      projectId: existing.projectId,
      entityType: 'TASK',
      entityId: taskId,
      action: 'TASK_DELETED',
      summary: `Deleted task ${existing.code}: ${existing.title}`,
    });

    getSocketServer()?.to(`org:${organizationId}`).emit('task:changed', {
      organizationId,
      projectId: existing.projectId,
      taskId,
      action: 'DELETED',
      actorId,
    });

    return { deleted: true };
  },

  async addSubtask(organizationId: string, taskId: string, title: string) {
    const task = await prisma.task.findFirst({ where: { id: taskId, organizationId } });
    if (!task) throw new AppError(404, 'NOT_FOUND', 'Task not found');
    const count = await prisma.subtask.count({ where: { taskId } });
    return prisma.subtask.create({
      data: { taskId, title, position: count },
    });
  },

  async updateSubtask(
    organizationId: string,
    taskId: string,
    subtaskId: string,
    input: { title?: string; isCompleted?: boolean }
  ) {
    const task = await prisma.task.findFirst({ where: { id: taskId, organizationId } });
    if (!task) throw new AppError(404, 'NOT_FOUND', 'Task not found');

    const subtask = await prisma.subtask.findFirst({ where: { id: subtaskId, taskId } });
    if (!subtask) throw new AppError(404, 'NOT_FOUND', 'Subtask not found');

    return prisma.subtask.update({
      where: { id: subtaskId },
      data: input,
    });
  },

  async deleteSubtask(organizationId: string, taskId: string, subtaskId: string) {
    const task = await prisma.task.findFirst({ where: { id: taskId, organizationId } });
    if (!task) throw new AppError(404, 'NOT_FOUND', 'Task not found');
    await prisma.subtask.deleteMany({ where: { id: subtaskId, taskId } });
    return { deleted: true };
  },

  async addDependency(organizationId: string, taskId: string, dependsOnId: string) {
    if (taskId === dependsOnId) {
      throw new AppError(400, 'SELF_DEPENDENCY', 'A task cannot depend on itself');
    }

    const [task, blocker] = await Promise.all([
      prisma.task.findFirst({ where: { id: taskId, organizationId } }),
      prisma.task.findFirst({ where: { id: dependsOnId, organizationId } }),
    ]);

    if (!task || !blocker) {
      throw new AppError(404, 'NOT_FOUND', 'Task or dependency task not found in this organization');
    }

    return prisma.taskDependency.create({
      data: { taskId, dependsOnId },
      include: { dependsOn: { select: { id: true, code: true, title: true, status: true } } },
    });
  },

  async removeDependency(organizationId: string, taskId: string, dependencyId: string) {
    const task = await prisma.task.findFirst({ where: { id: taskId, organizationId } });
    if (!task) throw new AppError(404, 'NOT_FOUND', 'Task not found');
    await prisma.taskDependency.deleteMany({ where: { id: dependencyId, taskId } });
    return { deleted: true };
  },

  async addComment(organizationId: string, actorId: string, actorName: string, taskId: string, content: string) {
    const task = await prisma.task.findFirst({
      where: { id: taskId, organizationId },
    });
    if (!task) throw new AppError(404, 'NOT_FOUND', 'Task not found');

    const mentions = extractMentions(content);
    const comment = await prisma.comment.create({
      data: {
        taskId,
        authorId: actorId,
        content,
        mentions,
      },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } },
      },
    });

    if (task.assigneeId && task.assigneeId !== actorId) {
      await notificationService.notify({
        organizationId,
        userId: task.assigneeId,
        type: NotificationType.COMMENT_ADDED,
        title: `New Comment on ${task.code}`,
        message: `${actorName} commented: "${content.slice(0, 90)}"`,
        link: '/tasks',
      });
    }

    if (mentions.length > 0) {
      const members = await prisma.organizationMember.findMany({
        where: { organizationId },
        include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } },
      });

      for (const m of members) {
        const handle = m.user.email.split('@')[0].toLowerCase();
        if (mentions.includes(handle) && m.user.id !== actorId) {
          await notificationService.notify({
            organizationId,
            userId: m.user.id,
            type: NotificationType.COMMENT_MENTION,
            title: `Mentioned in ${task.code}`,
            message: `${actorName} mentioned you: "${content.slice(0, 90)}"`,
            link: '/tasks',
          });
        }
      }
    }

    getSocketServer()?.to(`org:${organizationId}`).emit('comment:added', {
      organizationId,
      projectId: task.projectId,
      taskId,
      commentId: comment.id,
    });

    return comment;
  },

  async addAttachment(
    organizationId: string,
    actorId: string,
    taskId: string,
    file: Express.Multer.File
  ) {
    const task = await prisma.task.findFirst({ where: { id: taskId, organizationId } });
    if (!task) throw new AppError(404, 'NOT_FOUND', 'Task not found');

    const attachment = await prisma.attachment.create({
      data: {
        taskId,
        uploadedById: actorId,
        fileName: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storagePath: `/uploads/${file.filename}`,
      },
      include: {
        uploadedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    await activityRepository.create({
      organizationId,
      actorId,
      projectId: task.projectId,
      entityType: 'ATTACHMENT',
      entityId: attachment.id,
      action: 'ATTACHMENT_UPLOADED',
      summary: `Uploaded "${file.originalname}" to ${task.code}`,
    });

    return attachment;
  },
};

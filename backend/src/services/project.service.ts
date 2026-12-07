import { MilestoneStatus, NotificationType, Priority, ProjectStatus, Role } from '@prisma/client';
import { prisma } from '../config/database';
import { activityRepository } from '../repositories/activity.repository';
import { projectRepository } from '../repositories/project.repository';
import { getSocketServer } from '../sockets';
import { AppError } from '../utils/AppError';
import { buildPaginationMeta, parsePagination } from '../utils/pagination';
import { notificationService } from './notification.service';

export const projectService = {
  async list(
    organizationId: string,
    query: { status?: ProjectStatus; search?: string; page?: unknown; limit?: unknown }
  ) {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const { items, total } = await projectRepository.list(organizationId, {
      status: query.status,
      search: query.search,
      skip,
      take: limit,
    });
    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
    };
  },

  async getById(organizationId: string, projectId: string) {
    const project = await projectRepository.findById(organizationId, projectId);
    if (!project) {
      throw new AppError(404, 'NOT_FOUND', 'Project not found in this organization');
    }
    return project;
  },

  async create(
    organizationId: string,
    actorId: string,
    input: {
      name: string;
      key: string;
      description?: string;
      status: ProjectStatus;
      priority: Priority;
      departmentId?: string | null;
      teamId?: string | null;
      managerId?: string | null;
      startDate?: string | null;
      deadline?: string | null;
      memberIds?: string[];
    }
  ) {
    const existingKey = await prisma.project.findUnique({
      where: { organizationId_key: { organizationId, key: input.key } },
    });
    if (existingKey) {
      throw new AppError(409, 'PROJECT_KEY_EXISTS', `Project key "${input.key}" already exists`);
    }

    const memberSet = new Set<string>(input.memberIds ?? []);
    memberSet.add(actorId);
    if (input.managerId) {
      memberSet.add(input.managerId);
    }

    const project = await prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          organizationId,
          createdById: actorId,
          managerId: input.managerId ?? actorId,
          departmentId: input.departmentId ?? null,
          teamId: input.teamId ?? null,
          name: input.name,
          key: input.key,
          description: input.description,
          status: input.status,
          priority: input.priority,
          startDate: input.startDate ? new Date(input.startDate) : null,
          deadline: input.deadline ? new Date(input.deadline) : null,
        },
      });

      await tx.projectMember.createMany({
        data: Array.from(memberSet).map((uid) => ({
          projectId: created.id,
          userId: uid,
          role: uid === (input.managerId ?? actorId) ? Role.PROJECT_MANAGER : Role.EMPLOYEE,
        })),
        skipDuplicates: true,
      });

      return created;
    });

    await activityRepository.create({
      organizationId,
      actorId,
      projectId: project.id,
      entityType: 'PROJECT',
      entityId: project.id,
      action: 'PROJECT_CREATED',
      summary: `Created project ${project.name} (${project.key})`,
    });

    if (input.managerId && input.managerId !== actorId) {
      await notificationService.notify({
        organizationId,
        userId: input.managerId,
        type: NotificationType.PROJECT_UPDATED,
        title: `Assigned as Project Manager: ${project.key}`,
        message: `You were assigned to manage project "${project.name}".`,
        link: `/projects/${project.id}`,
      });
    }

    getSocketServer()?.to(`org:${organizationId}`).emit('project:updated', { projectId: project.id });
    return projectRepository.findById(organizationId, project.id);
  },

  async update(
    organizationId: string,
    actorId: string,
    projectId: string,
    input: {
      name?: string;
      description?: string | null;
      status?: ProjectStatus;
      priority?: Priority;
      progress?: number;
      departmentId?: string | null;
      teamId?: string | null;
      managerId?: string | null;
      startDate?: string | null;
      deadline?: string | null;
    }
  ) {
    const existing = await prisma.project.findFirst({
      where: { id: projectId, organizationId },
    });
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Project not found');
    }

    const completedAt =
      input.status === ProjectStatus.COMPLETED && existing.status !== ProjectStatus.COMPLETED
        ? new Date()
        : input.status && input.status !== ProjectStatus.COMPLETED
          ? null
          : existing.completedAt;

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: {
        ...input,
        startDate:
          input.startDate === undefined ? undefined : input.startDate ? new Date(input.startDate) : null,
        deadline:
          input.deadline === undefined ? undefined : input.deadline ? new Date(input.deadline) : null,
        completedAt,
        progress: input.status === ProjectStatus.COMPLETED ? 100 : input.progress,
      },
    });

    await activityRepository.create({
      organizationId,
      actorId,
      projectId,
      entityType: 'PROJECT',
      entityId: projectId,
      action: 'PROJECT_UPDATED',
      summary: `Updated project ${updated.name} (${updated.status})`,
    });

    getSocketServer()?.to(`org:${organizationId}`).emit('project:updated', { projectId });
    return projectRepository.findById(organizationId, projectId);
  },

  async remove(organizationId: string, actorId: string, projectId: string) {
    const existing = await prisma.project.findFirst({
      where: { id: projectId, organizationId },
    });
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Project not found');
    }

    await prisma.project.delete({ where: { id: projectId } });

    await activityRepository.create({
      organizationId,
      actorId,
      entityType: 'PROJECT',
      entityId: projectId,
      action: 'PROJECT_DELETED',
      summary: `Deleted project ${existing.name} (${existing.key})`,
    });

    return { deleted: true };
  },

  async addMember(organizationId: string, actorId: string, projectId: string, userId: string, role: Role) {
    const project = await prisma.project.findFirst({ where: { id: projectId, organizationId } });
    if (!project) {
      throw new AppError(404, 'NOT_FOUND', 'Project not found');
    }

    const orgMember = await prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
    });
    if (!orgMember) {
      throw new AppError(400, 'NOT_ORG_MEMBER', 'User must be a member of the organization first');
    }

    const member = await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId, userId } },
      update: { role },
      create: { projectId, userId, role },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
      },
    });

    await notificationService.notify({
      organizationId,
      userId,
      type: NotificationType.PROJECT_UPDATED,
      title: `Added to Project: ${project.key}`,
      message: `You were added to "${project.name}" as ${role}.`,
      link: `/projects/${projectId}`,
    });

    await activityRepository.create({
      organizationId,
      actorId,
      projectId,
      entityType: 'PROJECT_MEMBER',
      entityId: member.id,
      action: 'PROJECT_MEMBER_ADDED',
      summary: `Added ${member.user.firstName} ${member.user.lastName} to ${project.name}`,
    });

    return member;
  },

  async removeMember(organizationId: string, projectId: string, userId: string) {
    const project = await prisma.project.findFirst({ where: { id: projectId, organizationId } });
    if (!project) {
      throw new AppError(404, 'NOT_FOUND', 'Project not found');
    }
    await prisma.projectMember.deleteMany({ where: { projectId, userId } });
    return { removed: true };
  },

  async createMilestone(
    organizationId: string,
    actorId: string,
    projectId: string,
    input: { title: string; description?: string; status: MilestoneStatus; dueDate: string }
  ) {
    const project = await prisma.project.findFirst({ where: { id: projectId, organizationId } });
    if (!project) {
      throw new AppError(404, 'NOT_FOUND', 'Project not found');
    }

    const milestone = await prisma.milestone.create({
      data: {
        projectId,
        title: input.title,
        description: input.description,
        status: input.status,
        dueDate: new Date(input.dueDate),
        completedAt: input.status === MilestoneStatus.COMPLETED ? new Date() : null,
      },
    });

    await activityRepository.create({
      organizationId,
      actorId,
      projectId,
      entityType: 'MILESTONE',
      entityId: milestone.id,
      action: 'MILESTONE_CREATED',
      summary: `Added milestone "${milestone.title}" to ${project.name}`,
    });

    return milestone;
  },

  async updateMilestone(
    organizationId: string,
    projectId: string,
    milestoneId: string,
    input: { title?: string; description?: string; status?: MilestoneStatus; dueDate?: string }
  ) {
    const project = await prisma.project.findFirst({ where: { id: projectId, organizationId } });
    if (!project) {
      throw new AppError(404, 'NOT_FOUND', 'Project not found');
    }

    const milestone = await prisma.milestone.findFirst({ where: { id: milestoneId, projectId } });
    if (!milestone) {
      throw new AppError(404, 'NOT_FOUND', 'Milestone not found');
    }

    return prisma.milestone.update({
      where: { id: milestoneId },
      data: {
        ...input,
        dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
        completedAt:
          input.status === MilestoneStatus.COMPLETED ? new Date() : input.status ? null : undefined,
      },
    });
  },
};

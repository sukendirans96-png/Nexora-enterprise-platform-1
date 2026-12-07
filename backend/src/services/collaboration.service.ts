import { NotificationType } from '@prisma/client';
import { prisma } from '../config/database';
import { activityRepository } from '../repositories/activity.repository';
import { collaborationRepository } from '../repositories/collaboration.repository';
import { getSocketServer } from '../sockets';
import { AppError } from '../utils/AppError';
import { extractMentions } from '../utils/response';
import { notificationService } from './notification.service';

export const collaborationService = {
  listTeams(organizationId: string) {
    return collaborationRepository.listTeams(organizationId);
  },

  async createTeam(
    organizationId: string,
    actorId: string,
    input: { name: string; description?: string; departmentId?: string | null }
  ) {
    const team = await prisma.team.create({
      data: {
        organizationId,
        name: input.name,
        description: input.description,
        departmentId: input.departmentId ?? null,
      },
    });

    await activityRepository.create({
      organizationId,
      actorId,
      entityType: 'TEAM',
      entityId: team.id,
      action: 'TEAM_CREATED',
      summary: `Created team "${team.name}"`,
    });

    return team;
  },

  async addTeamMember(organizationId: string, teamId: string, userId: string, isLead: boolean) {
    const team = await prisma.team.findFirst({ where: { id: teamId, organizationId } });
    if (!team) throw new AppError(404, 'NOT_FOUND', 'Team not found');

    const orgMember = await prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
    });
    if (!orgMember) throw new AppError(400, 'NOT_ORG_MEMBER', 'User is not part of this organization');

    return prisma.teamMember.upsert({
      where: { teamId_userId: { teamId, userId } },
      update: { isLead },
      create: { teamId, userId, isLead },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true, jobTitle: true } },
      },
    });
  },

  async removeTeamMember(organizationId: string, teamId: string, userId: string) {
    const team = await prisma.team.findFirst({ where: { id: teamId, organizationId } });
    if (!team) throw new AppError(404, 'NOT_FOUND', 'Team not found');
    await prisma.teamMember.deleteMany({ where: { teamId, userId } });
    return { removed: true };
  },

  listDiscussions(organizationId: string, projectId?: string, teamId?: string) {
    return collaborationRepository.listDiscussions(organizationId, projectId, teamId);
  },

  async createDiscussion(
    organizationId: string,
    actorId: string,
    input: {
      title: string;
      content: string;
      projectId?: string | null;
      teamId?: string | null;
      isPinned?: boolean;
    }
  ) {
    const discussion = await prisma.discussion.create({
      data: {
        organizationId,
        authorId: actorId,
        title: input.title,
        content: input.content,
        projectId: input.projectId ?? null,
        teamId: input.teamId ?? null,
        isPinned: input.isPinned ?? false,
      },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } },
        project: { select: { id: true, name: true, key: true } },
        team: { select: { id: true, name: true } },
        comments: true,
      },
    });

    await activityRepository.create({
      organizationId,
      actorId,
      projectId: input.projectId ?? null,
      entityType: 'DISCUSSION',
      entityId: discussion.id,
      action: 'DISCUSSION_CREATED',
      summary: `Started discussion "${discussion.title}"`,
    });

    return discussion;
  },

  async replyDiscussion(
    organizationId: string,
    actorId: string,
    actorName: string,
    discussionId: string,
    content: string
  ) {
    const discussion = await prisma.discussion.findFirst({
      where: { id: discussionId, organizationId },
    });
    if (!discussion) throw new AppError(404, 'NOT_FOUND', 'Discussion not found');

    const mentions = extractMentions(content);
    const comment = await prisma.comment.create({
      data: {
        discussionId,
        authorId: actorId,
        content,
        mentions,
      },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } },
      },
    });

    if (discussion.authorId !== actorId) {
      await notificationService.notify({
        organizationId,
        userId: discussion.authorId,
        type: NotificationType.COMMENT_ADDED,
        title: `Reply in "${discussion.title}"`,
        message: `${actorName} replied: "${content.slice(0, 90)}"`,
        link: '/teams',
      });
    }

    if (mentions.length > 0) {
      const members = await prisma.organizationMember.findMany({
        where: { organizationId },
        include: { user: { select: { id: true, email: true } } },
      });
      for (const m of members) {
        const handle = m.user.email.split('@')[0].toLowerCase();
        if (mentions.includes(handle) && m.user.id !== actorId) {
          await notificationService.notify({
            organizationId,
            userId: m.user.id,
            type: NotificationType.COMMENT_MENTION,
            title: `Mentioned in "${discussion.title}"`,
            message: `${actorName} mentioned you in a discussion.`,
            link: '/teams',
          });
        }
      }
    }

    getSocketServer()?.to(`org:${organizationId}`).emit('comment:added', {
      organizationId,
      discussionId,
      commentId: comment.id,
    });

    return comment;
  },

  listActivityLogs(organizationId: string, limit = 30, projectId?: string) {
    return activityRepository.listRecent(organizationId, limit, projectId);
  },
};

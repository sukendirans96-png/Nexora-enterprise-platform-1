import { prisma } from '../config/database';

export const collaborationRepository = {
  listTeams(organizationId: string) {
    return prisma.team.findMany({
      where: { organizationId },
      include: {
        department: { select: { id: true, name: true, code: true } },
        members: {
          include: {
            user: {
              select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true, jobTitle: true },
            },
          },
          orderBy: [{ isLead: 'desc' }, { joinedAt: 'asc' }],
        },
        _count: { select: { projects: true, discussions: true } },
      },
      orderBy: { name: 'asc' },
    });
  },

  listDiscussions(organizationId: string, projectId?: string, teamId?: string) {
    return prisma.discussion.findMany({
      where: {
        organizationId,
        ...(projectId ? { projectId } : {}),
        ...(teamId ? { teamId } : {}),
      },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } },
        project: { select: { id: true, name: true, key: true } },
        team: { select: { id: true, name: true } },
        comments: {
          include: {
            author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
    });
  },
};

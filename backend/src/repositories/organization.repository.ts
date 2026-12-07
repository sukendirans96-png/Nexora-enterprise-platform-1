import { InvitationStatus, Role } from '@prisma/client';
import { prisma } from '../config/database';
import { userPublicSelect } from './user.repository';

export const organizationRepository = {
  findById(id: string) {
    return prisma.organization.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            members: true,
            departments: true,
            teams: true,
            projects: true,
          },
        },
      },
    });
  },

  listUserOrganizations(userId: string) {
    return prisma.organizationMember.findMany({
      where: { userId },
      include: {
        organization: {
          include: {
            _count: {
              select: {
                members: true,
                projects: true,
                teams: true,
              },
            },
          },
        },
        department: true,
      },
      orderBy: { joinedAt: 'asc' },
    });
  },

  listMembers(organizationId: string) {
    return prisma.organizationMember.findMany({
      where: { organizationId },
      include: {
        user: { select: userPublicSelect },
        department: true,
      },
      orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
    });
  },

  updateMember(organizationId: string, memberId: string, data: { role?: Role; departmentId?: string | null }) {
    return prisma.organizationMember.updateMany({
      where: { id: memberId, organizationId },
      data,
    });
  },

  removeMember(organizationId: string, memberId: string) {
    return prisma.organizationMember.deleteMany({
      where: { id: memberId, organizationId },
    });
  },

  listDepartments(organizationId: string) {
    return prisma.department.findMany({
      where: { organizationId },
      include: {
        _count: {
          select: { members: true, teams: true, projects: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  },

  listInvitations(organizationId: string) {
    return prisma.organizationInvitation.findMany({
      where: { organizationId, status: InvitationStatus.PENDING },
      include: {
        department: true,
        invitedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  },
};

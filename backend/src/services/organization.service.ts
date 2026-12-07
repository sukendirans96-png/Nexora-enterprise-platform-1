import { InvitationStatus, NotificationType, Role } from '@prisma/client';
import { prisma } from '../config/database';
import { activityRepository } from '../repositories/activity.repository';
import { organizationRepository } from '../repositories/organization.repository';
import { AppError } from '../utils/AppError';
import { generateOpaqueToken } from '../utils/jwt';
import { emailService } from './email.service';
import { notificationService } from './notification.service';

export const organizationService = {
  async listForUser(userId: string) {
    const memberships = await organizationRepository.listUserOrganizations(userId);
    return memberships.map((m) => ({
      membershipId: m.id,
      role: m.role,
      joinedAt: m.joinedAt,
      department: m.department,
      organization: m.organization,
    }));
  },

  async createOrganization(
    userId: string,
    input: {
      name: string;
      slug?: string;
      description?: string;
      industry?: string;
      website?: string;
      timezone?: string;
    }
  ) {
    const baseSlug = (
      input.slug ||
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
    ).slice(0, 48);

    const slug = `${baseSlug || 'org'}-${Math.random().toString(36).slice(2, 6)}`;

    const created = await prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: input.name,
          slug,
          description: input.description,
          industry: input.industry,
          website: input.website || null,
          timezone: input.timezone ?? 'UTC',
        },
      });

      await tx.organizationMember.create({
        data: {
          organizationId: org.id,
          userId,
          role: Role.ORG_ADMIN,
        },
      });

      await tx.userPreference.upsert({
        where: { userId },
        update: { defaultOrganizationId: org.id },
        create: { userId, defaultOrganizationId: org.id },
      });

      return org;
    });

    await activityRepository.create({
      organizationId: created.id,
      actorId: userId,
      entityType: 'ORGANIZATION',
      entityId: created.id,
      action: 'ORG_CREATED',
      summary: `Created organization ${created.name}`,
    });

    return created;
  },

  async getCurrent(organizationId: string) {
    const org = await organizationRepository.findById(organizationId);
    if (!org) {
      throw new AppError(404, 'NOT_FOUND', 'Organization not found');
    }
    return org;
  },

  async updateCurrent(
    organizationId: string,
    actorId: string,
    input: {
      name?: string;
      description?: string | null;
      industry?: string | null;
      website?: string | null;
      timezone?: string;
    }
  ) {
    const updated = await prisma.organization.update({
      where: { id: organizationId },
      data: {
        ...input,
        website: input.website === '' ? null : input.website,
      },
    });

    await activityRepository.create({
      organizationId,
      actorId,
      entityType: 'ORGANIZATION',
      entityId: organizationId,
      action: 'ORG_UPDATED',
      summary: `Updated settings for ${updated.name}`,
    });

    return updated;
  },

  listMembers(organizationId: string) {
    return organizationRepository.listMembers(organizationId);
  },

  async updateMember(
    organizationId: string,
    actorId: string,
    memberId: string,
    input: { role?: Role; departmentId?: string | null }
  ) {
    const target = await prisma.organizationMember.findFirst({
      where: { id: memberId, organizationId },
      include: { user: { select: { firstName: true, lastName: true } } },
    });

    if (!target) {
      throw new AppError(404, 'NOT_FOUND', 'Organization member not found');
    }

    if (input.departmentId) {
      const dept = await prisma.department.findFirst({
        where: { id: input.departmentId, organizationId },
      });
      if (!dept) {
        throw new AppError(400, 'INVALID_DEPARTMENT', 'Department does not belong to this organization');
      }
    }

    const updated = await prisma.organizationMember.update({
      where: { id: target.id },
      data: {
        ...(input.role ? { role: input.role } : {}),
        ...(input.departmentId !== undefined ? { departmentId: input.departmentId } : {}),
      },
      include: { user: true, department: true },
    });

    await activityRepository.create({
      organizationId,
      actorId,
      entityType: 'MEMBER',
      entityId: target.id,
      action: 'MEMBER_UPDATED',
      summary: `Updated role/department for ${target.user.firstName} ${target.user.lastName}`,
    });

    return updated;
  },

  async removeMember(organizationId: string, actorId: string, memberId: string) {
    const target = await prisma.organizationMember.findFirst({
      where: { id: memberId, organizationId },
    });
    if (!target) {
      throw new AppError(404, 'NOT_FOUND', 'Organization member not found');
    }
    if (target.userId === actorId) {
      throw new AppError(400, 'CANNOT_REMOVE_SELF', 'You cannot remove your own membership');
    }

    await prisma.organizationMember.delete({ where: { id: target.id } });
    return { removed: true };
  },

  listDepartments(organizationId: string) {
    return organizationRepository.listDepartments(organizationId);
  },

  async createDepartment(
    organizationId: string,
    actorId: string,
    input: { name: string; code: string; description?: string }
  ) {
    const dept = await prisma.department.create({
      data: {
        organizationId,
        name: input.name,
        code: input.code,
        description: input.description,
      },
    });

    await activityRepository.create({
      organizationId,
      actorId,
      entityType: 'DEPARTMENT',
      entityId: dept.id,
      action: 'DEPARTMENT_CREATED',
      summary: `Created department ${dept.name} (${dept.code})`,
    });

    return dept;
  },

  async deleteDepartment(organizationId: string, departmentId: string) {
    const existing = await prisma.department.findFirst({
      where: { id: departmentId, organizationId },
    });
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Department not found');
    }
    await prisma.department.delete({ where: { id: departmentId } });
    return { deleted: true };
  },

  listInvitations(organizationId: string) {
    return organizationRepository.listInvitations(organizationId);
  },

  async inviteMember(
    organizationId: string,
    actorId: string,
    actorName: string,
    input: { email: string; role: Role; departmentId?: string | null }
  ) {
    const org = await prisma.organization.findUnique({ where: { id: organizationId } });
    if (!org) {
      throw new AppError(404, 'NOT_FOUND', 'Organization not found');
    }

    const existingUser = await prisma.user.findUnique({ where: { email: input.email } });
    if (existingUser) {
      const existingMember = await prisma.organizationMember.findUnique({
        where: {
          organizationId_userId: { organizationId, userId: existingUser.id },
        },
      });
      if (existingMember) {
        throw new AppError(409, 'ALREADY_MEMBER', 'This user is already a member of the organization');
      }
    }

    const token = generateOpaqueToken(24);
    const invitation = await prisma.organizationInvitation.create({
      data: {
        organizationId,
        email: input.email,
        role: input.role,
        departmentId: input.departmentId ?? null,
        token,
        invitedById: actorId,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      include: { department: true },
    });

    await emailService.sendInvitationEmail(input.email, org.name, actorName, token);

    if (existingUser) {
      await notificationService.notify({
        organizationId,
        userId: existingUser.id,
        type: NotificationType.INVITATION,
        title: `Invitation to ${org.name}`,
        message: `${actorName} invited you to join ${org.name} as ${input.role}.`,
        link: '/organization',
      });
    }

    await activityRepository.create({
      organizationId,
      actorId,
      entityType: 'INVITATION',
      entityId: invitation.id,
      action: 'MEMBER_INVITED',
      summary: `Invited ${input.email} as ${input.role}`,
    });

    return invitation;
  },

  async revokeInvitation(organizationId: string, invitationId: string) {
    const existing = await prisma.organizationInvitation.findFirst({
      where: { id: invitationId, organizationId },
    });
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Invitation not found');
    }
    await prisma.organizationInvitation.update({
      where: { id: invitationId },
      data: { status: InvitationStatus.REVOKED },
    });
    return { revoked: true };
  },

  async acceptInvitation(userId: string, userEmail: string, token: string) {
    const invitation = await prisma.organizationInvitation.findUnique({
      where: { token },
    });
    if (!invitation || invitation.status !== InvitationStatus.PENDING || invitation.expiresAt < new Date()) {
      throw new AppError(400, 'INVALID_INVITATION', 'Invitation token is invalid or expired');
    }
    if (invitation.email.toLowerCase() !== userEmail.toLowerCase()) {
      throw new AppError(403, 'FORBIDDEN', 'Invitation was issued to a different email address');
    }

    await prisma.$transaction([
      prisma.organizationMember.upsert({
        where: {
          organizationId_userId: { organizationId: invitation.organizationId, userId },
        },
        update: { role: invitation.role, departmentId: invitation.departmentId },
        create: {
          organizationId: invitation.organizationId,
          userId,
          role: invitation.role,
          departmentId: invitation.departmentId,
        },
      }),
      prisma.organizationInvitation.update({
        where: { id: invitation.id },
        data: { status: InvitationStatus.ACCEPTED },
      }),
    ]);

    return { accepted: true, organizationId: invitation.organizationId };
  },
};

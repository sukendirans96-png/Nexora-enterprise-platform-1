import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../utils/AppError';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function requireTenant(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }

    const headerOrgId = req.headers['x-organization-id'];
    const requestedOrgId =
      typeof headerOrgId === 'string' && headerOrgId.trim().length > 0
        ? headerOrgId.trim()
        : undefined;

    if (requestedOrgId) {
      if (!UUID_REGEX.test(requestedOrgId)) {
        throw new AppError(400, 'INVALID_TENANT_ID', 'X-Organization-Id must be a valid UUID');
      }

      const membership = await prisma.organizationMember.findUnique({
        where: {
          organizationId_userId: {
            organizationId: requestedOrgId,
            userId: req.user.userId,
          },
        },
      });

      if (!membership) {
        throw new AppError(
          403,
          'TENANT_ACCESS_DENIED',
          'You do not have access to the specified organization'
        );
      }

      req.tenant = {
        organizationId: membership.organizationId,
        organizationRole: membership.role,
        membershipId: membership.id,
      };
      next();
      return;
    }

    // Fallback to user's default organization preference or earliest membership
    const preference = await prisma.userPreference.findUnique({
      where: { userId: req.user.userId },
      select: { defaultOrganizationId: true },
    });

    if (preference?.defaultOrganizationId) {
      const preferredMembership = await prisma.organizationMember.findUnique({
        where: {
          organizationId_userId: {
            organizationId: preference.defaultOrganizationId,
            userId: req.user.userId,
          },
        },
      });
      if (preferredMembership) {
        req.tenant = {
          organizationId: preferredMembership.organizationId,
          organizationRole: preferredMembership.role,
          membershipId: preferredMembership.id,
        };
        next();
        return;
      }
    }

    const firstMembership = await prisma.organizationMember.findFirst({
      where: { userId: req.user.userId },
      orderBy: { joinedAt: 'asc' },
    });

    if (!firstMembership) {
      throw new AppError(
        403,
        'NO_ORGANIZATION',
        'User does not belong to any active organization. Create or join an organization first.'
      );
    }

    req.tenant = {
      organizationId: firstMembership.organizationId,
      organizationRole: firstMembership.role,
      membershipId: firstMembership.id,
    };

    next();
  } catch (error) {
    next(error);
  }
}

import { Role } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';

const ROLE_WEIGHT: Record<Role, number> = {
  EMPLOYEE: 1,
  TEAM_LEADER: 2,
  PROJECT_MANAGER: 3,
  ORG_ADMIN: 4,
  SUPER_ADMIN: 5,
};

export function hasMinimumRole(currentRole: Role, minimumRole: Role): boolean {
  return ROLE_WEIGHT[currentRole] >= ROLE_WEIGHT[minimumRole];
}

export function authorizeRoles(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    const effectiveRole = req.tenant?.organizationRole ?? req.user.globalRole;
    if (req.user.globalRole === Role.SUPER_ADMIN && !req.tenant) {
      next();
      return;
    }

    if (!allowedRoles.includes(effectiveRole) && req.user.globalRole !== Role.SUPER_ADMIN) {
      next(
        new AppError(
          403,
          'FORBIDDEN',
          `Insufficient permissions. Required roles: ${allowedRoles.join(', ')}`
        )
      );
      return;
    }

    next();
  };
}

export function requireMinRole(minimumRole: Role) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    const effectiveRole = req.tenant?.organizationRole ?? req.user.globalRole;
    const isAllowed =
      hasMinimumRole(effectiveRole, minimumRole) ||
      (req.user.globalRole === Role.SUPER_ADMIN && req.tenant !== undefined);

    if (!isAllowed) {
      next(
        new AppError(
          403,
          'FORBIDDEN',
          `Insufficient permissions. Minimum required role: ${minimumRole}`
        )
      );
      return;
    }

    next();
  };
}

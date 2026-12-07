import { Role } from '@prisma/client';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  globalRole: Role;
  firstName: string;
  lastName: string;
}

export interface TenantContext {
  organizationId: string;
  organizationRole: Role;
  membershipId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      tenant?: TenantContext;
    }
  }
}

export {};

import { AuthTokenType, InvitationStatus, Role } from '@prisma/client';
import { prisma } from '../config/database';
import { userRepository } from '../repositories/user.repository';
import { AppError } from '../utils/AppError';
import {
  generateOpaqueToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt';
import { hashPassword, verifyPassword } from '../utils/password';
import { emailService } from './email.service';

interface RegisterInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  organizationName?: string;
  invitationToken?: string;
}

function slugifyOrgName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'org'}-${suffix}`;
}

export const authService = {
  async issueTokenPair(
    user: { id: string; email: string; globalRole: Role; firstName: string; lastName: string },
    meta?: { userAgent?: string; ipAddress?: string }
  ) {
    const rawRefreshToken = generateOpaqueToken(40);
    const tokenHash = hashToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const tokenRecord = await userRepository.createRefreshToken({
      userId: user.id,
      tokenHash,
      expiresAt,
      userAgent: meta?.userAgent,
      ipAddress: meta?.ipAddress,
    });

    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      globalRole: user.globalRole,
      firstName: user.firstName,
      lastName: user.lastName,
    });

    const refreshToken = signRefreshToken({
      sub: user.id,
      tokenId: tokenRecord.id,
    });

    // Store hash of the signed JWT refresh token as well for exact lookup
    await prisma.refreshToken.update({
      where: { id: tokenRecord.id },
      data: { tokenHash: hashToken(refreshToken) },
    });

    return { accessToken, refreshToken };
  },

  async register(input: RegisterInput, meta?: { userAgent?: string; ipAddress?: string }) {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const rawVerifyToken = generateOpaqueToken(32);

    const result = await prisma.$transaction(async (tx) => {
      let invitation = null;
      if (input.invitationToken) {
        invitation = await tx.organizationInvitation.findUnique({
          where: { token: input.invitationToken },
        });
        if (
          !invitation ||
          invitation.status !== InvitationStatus.PENDING ||
          invitation.expiresAt < new Date()
        ) {
          throw new AppError(400, 'INVALID_INVITATION', 'Invitation token is invalid or expired');
        }
        if (invitation.email.toLowerCase() !== input.email.toLowerCase()) {
          throw new AppError(400, 'INVITATION_EMAIL_MISMATCH', 'Registration email must match the invitation email');
        }
      }

      const assignedGlobalRole = invitation ? invitation.role : Role.ORG_ADMIN;

      const user = await tx.user.create({
        data: {
          email: input.email,
          passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
          globalRole: assignedGlobalRole,
          isEmailVerified: Boolean(invitation),
        },
      });

      let orgId: string;
      if (invitation) {
        await tx.organizationMember.create({
          data: {
            organizationId: invitation.organizationId,
            userId: user.id,
            role: invitation.role,
            departmentId: invitation.departmentId,
          },
        });
        await tx.organizationInvitation.update({
          where: { id: invitation.id },
          data: { status: InvitationStatus.ACCEPTED },
        });
        orgId = invitation.organizationId;
      } else {
        const orgName = input.organizationName?.trim() || `${input.firstName}'s Workspace`;
        const org = await tx.organization.create({
          data: {
            name: orgName,
            slug: slugifyOrgName(orgName),
          },
        });
        await tx.organizationMember.create({
          data: {
            organizationId: org.id,
            userId: user.id,
            role: Role.ORG_ADMIN,
          },
        });
        orgId = org.id;
      }

      await tx.userPreference.create({
        data: {
          userId: user.id,
          defaultOrganizationId: orgId,
        },
      });

      await tx.authToken.create({
        data: {
          userId: user.id,
          type: AuthTokenType.EMAIL_VERIFICATION,
          tokenHash: hashToken(rawVerifyToken),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      return user;
    });

    await emailService.sendVerificationEmail(result.email, result.firstName, rawVerifyToken);
    const tokens = await this.issueTokenPair(result, meta);
    const profile = await userRepository.findById(result.id);

    return { user: profile, ...tokens };
  },

  async login(email: string, password: string, meta?: { userAgent?: string; ipAddress?: string }) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    if (!user.isActive) {
      throw new AppError(403, 'ACCOUNT_DISABLED', 'This account has been deactivated');
    }

    const isMatch = await verifyPassword(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.issueTokenPair(user, meta);
    const profile = await userRepository.findById(user.id);

    return { user: profile, ...tokens };
  },

  async refresh(rawRefreshToken: string, meta?: { userAgent?: string; ipAddress?: string }) {
    try {
      verifyRefreshToken(rawRefreshToken);
    } catch {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired');
    }

    const tokenHash = hashToken(rawRefreshToken);
    const stored = await userRepository.findRefreshToken(tokenHash);

    if (!stored) {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token was not recognized');
    }

    // Reuse detection: if an already-revoked token is replayed, revoke all user sessions
    if (stored.revokedAt) {
      await userRepository.revokeAllUserRefreshTokens(stored.userId);
      throw new AppError(401, 'TOKEN_REUSE_DETECTED', 'Session invalidated due to token reuse detection');
    }

    if (stored.expiresAt < new Date()) {
      throw new AppError(401, 'REFRESH_TOKEN_EXPIRED', 'Refresh token has expired');
    }

    await userRepository.revokeRefreshToken(stored.id);
    const tokens = await this.issueTokenPair(stored.user, meta);
    const profile = await userRepository.findById(stored.userId);

    return { user: profile, ...tokens };
  },

  async logout(rawRefreshToken?: string) {
    if (!rawRefreshToken) return;
    const tokenHash = hashToken(rawRefreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async forgotPassword(email: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      // Prevent account enumeration
      return { sent: true };
    }

    const rawResetToken = generateOpaqueToken(32);
    await userRepository.createAuthToken({
      userId: user.id,
      type: AuthTokenType.PASSWORD_RESET,
      tokenHash: hashToken(rawResetToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    await emailService.sendPasswordResetEmail(user.email, user.firstName, rawResetToken);
    return { sent: true };
  },

  async resetPassword(token: string, newPassword: string) {
    const tokenRecord = await userRepository.findValidAuthToken(
      hashToken(token),
      AuthTokenType.PASSWORD_RESET
    );

    if (!tokenRecord) {
      throw new AppError(400, 'INVALID_TOKEN', 'Password reset token is invalid or expired');
    }

    const passwordHash = await hashPassword(newPassword);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: tokenRecord.userId },
        data: { passwordHash },
      }),
      prisma.authToken.update({
        where: { id: tokenRecord.id },
        data: { usedAt: new Date() },
      }),
      prisma.refreshToken.updateMany({
        where: { userId: tokenRecord.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { reset: true };
  },

  async verifyEmail(token: string) {
    const tokenRecord = await userRepository.findValidAuthToken(
      hashToken(token),
      AuthTokenType.EMAIL_VERIFICATION
    );

    if (!tokenRecord) {
      throw new AppError(400, 'INVALID_TOKEN', 'Verification token is invalid or expired');
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: tokenRecord.userId },
        data: { isEmailVerified: true },
      }),
      prisma.authToken.update({
        where: { id: tokenRecord.id },
        data: { usedAt: new Date() },
      }),
    ]);

    return { verified: true };
  },

  async resendVerification(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError(404, 'NOT_FOUND', 'User not found');
    }
    if (user.isEmailVerified) {
      return { alreadyVerified: true };
    }

    const rawVerifyToken = generateOpaqueToken(32);
    await userRepository.createAuthToken({
      userId: user.id,
      type: AuthTokenType.EMAIL_VERIFICATION,
      tokenHash: hashToken(rawVerifyToken),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    await emailService.sendVerificationEmail(user.email, user.firstName, rawVerifyToken);
    return { sent: true };
  },
};

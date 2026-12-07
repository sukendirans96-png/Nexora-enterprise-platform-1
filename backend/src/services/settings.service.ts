import { ThemePreference } from '@prisma/client';
import { prisma } from '../config/database';
import { userRepository } from '../repositories/user.repository';
import { AppError } from '../utils/AppError';
import { hashPassword, verifyPassword } from '../utils/password';

export const settingsService = {
  async getSettings(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');

    const activeSessions = await prisma.refreshToken.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return { user, activeSessions };
  },

  async updateProfile(
    userId: string,
    input: { firstName?: string; lastName?: string; jobTitle?: string | null; bio?: string | null }
  ) {
    await prisma.user.update({
      where: { id: userId },
      data: input,
    });
    return userRepository.findById(userId);
  },

  async updateAvatar(userId: string, file: Express.Multer.File) {
    await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: `/uploads/${file.filename}` },
    });
    return userRepository.findById(userId);
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');

    const isValid = await verifyPassword(currentPassword, user.passwordHash);
    if (!isValid) {
      throw new AppError(400, 'INVALID_PASSWORD', 'Current password is incorrect');
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      }),
      prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { changed: true };
  },

  async updatePreferences(
    userId: string,
    input: {
      theme?: ThemePreference;
      emailNotifications?: boolean;
      inAppNotifications?: boolean;
      deadlineReminders?: boolean;
      mentionAlerts?: boolean;
      compactMode?: boolean;
      twoFactorHintEnabled?: boolean;
      defaultOrganizationId?: string | null;
    }
  ) {
    return prisma.userPreference.upsert({
      where: { userId },
      update: input,
      create: { userId, ...input },
    });
  },

  async revokeSession(userId: string, sessionId: string) {
    await prisma.refreshToken.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { revoked: true };
  },
};

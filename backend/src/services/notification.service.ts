import { prisma } from '../config/database';
import { CreateNotificationInput, notificationRepository } from '../repositories/notification.repository';
import { getSocketServer } from '../sockets';
import { buildPaginationMeta, parsePagination } from '../utils/pagination';

export const notificationService = {
  async notify(input: CreateNotificationInput) {
    const pref = await prisma.userPreference.findUnique({
      where: { userId: input.userId },
      select: { inAppNotifications: true },
    });

    if (pref && !pref.inAppNotifications) {
      return null;
    }

    const notification = await notificationRepository.create(input);

    const io = getSocketServer();
    if (io) {
      io.to(`user:${input.userId}`).emit('notification:new', {
        id: notification.id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        link: notification.link,
        createdAt: notification.createdAt.toISOString(),
      });
    }

    return notification;
  },

  async listForUser(
    organizationId: string,
    userId: string,
    query: { page?: unknown; limit?: unknown; unreadOnly?: boolean }
  ) {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const { items, total, unreadCount } = await notificationRepository.findForUser(
      organizationId,
      userId,
      skip,
      limit,
      query.unreadOnly
    );

    return {
      items,
      unreadCount,
      meta: buildPaginationMeta(page, limit, total),
    };
  },

  async markRead(organizationId: string, userId: string, notificationId: string) {
    await notificationRepository.markAsRead(organizationId, userId, notificationId);
    return { updated: true };
  },

  async markAllRead(organizationId: string, userId: string) {
    const result = await notificationRepository.markAllAsRead(organizationId, userId);
    return { count: result.count };
  },
};

import { NotificationType, Prisma } from '@prisma/client';
import { prisma } from '../config/database';

export interface CreateNotificationInput {
  organizationId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  metadata?: Prisma.InputJsonValue;
}

export const notificationRepository = {
  create(input: CreateNotificationInput) {
    return prisma.notification.create({
      data: {
        organizationId: input.organizationId,
        userId: input.userId,
        type: input.type,
        title: input.title,
        message: input.message,
        link: input.link,
        metadata: input.metadata,
      },
    });
  },

  async findForUser(organizationId: string, userId: string, skip: number, take: number, unreadOnly?: boolean) {
    const where: Prisma.NotificationWhereInput = {
      organizationId,
      userId,
      ...(unreadOnly ? { isRead: false } : {}),
    };

    const [items, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { organizationId, userId, isRead: false } }),
    ]);

    return { items, total, unreadCount };
  },

  markAsRead(organizationId: string, userId: string, id: string) {
    return prisma.notification.updateMany({
      where: { id, organizationId, userId },
      data: { isRead: true },
    });
  },

  markAllAsRead(organizationId: string, userId: string) {
    return prisma.notification.updateMany({
      where: { organizationId, userId, isRead: false },
      data: { isRead: true },
    });
  },
};

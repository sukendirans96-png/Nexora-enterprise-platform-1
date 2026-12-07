import { Request, Response } from 'express';
import { notificationService } from '../services/notification.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

export const notificationController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const unreadOnly = req.query.unreadOnly === 'true';
    const result = await notificationService.listForUser(
      req.tenant!.organizationId,
      req.user!.userId,
      { page: req.query.page, limit: req.query.limit, unreadOnly }
    );
    sendSuccess(
      res,
      { items: result.items, unreadCount: result.unreadCount },
      200,
      undefined,
      result.meta
    );
  }),

  markRead: asyncHandler(async (req: Request, res: Response) => {
    const result = await notificationService.markRead(
      req.tenant!.organizationId,
      req.user!.userId,
      req.params.id
    );
    sendSuccess(res, result);
  }),

  markAllRead: asyncHandler(async (req: Request, res: Response) => {
    const result = await notificationService.markAllRead(
      req.tenant!.organizationId,
      req.user!.userId
    );
    sendSuccess(res, result, 200, 'All notifications marked as read');
  }),
};

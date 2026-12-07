import { Request, Response } from 'express';
import { analyticsService } from '../services/analytics.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

export const dashboardController = {
  getMetrics: asyncHandler(async (req: Request, res: Response) => {
    const data = await analyticsService.getDashboard(req.tenant!.organizationId);
    sendSuccess(res, data);
  }),
};

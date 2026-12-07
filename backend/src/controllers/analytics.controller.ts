import { Request, Response } from 'express';
import { analyticsService } from '../services/analytics.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

export const analyticsController = {
  getOverview: asyncHandler(async (req: Request, res: Response) => {
    const data = await analyticsService.getDashboard(req.tenant!.organizationId);
    sendSuccess(res, data);
  }),

  exportCsv: asyncHandler(async (req: Request, res: Response) => {
    const csv = await analyticsService.exportCsv(req.tenant!.organizationId);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="nexora-analytics.csv"');
    res.status(200).send(csv);
  }),

  exportPdf: asyncHandler(async (req: Request, res: Response) => {
    const pdfBuffer = await analyticsService.exportPdf(req.tenant!.organizationId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="nexora-analytics-report.pdf"');
    res.status(200).send(pdfBuffer);
  }),
};

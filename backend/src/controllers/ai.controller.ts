import { Request, Response } from 'express';
import { aiService } from '../services/ai.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

export const aiController = {
  status: asyncHandler(async (_req: Request, res: Response) => {
    sendSuccess(res, aiService.getStatus());
  }),

  projectSummary: asyncHandler(async (req: Request, res: Response) => {
    const result = await aiService.summarizeProject(
      req.tenant!.organizationId,
      req.body.projectId
    );
    sendSuccess(res, result);
  }),

  taskDescription: asyncHandler(async (req: Request, res: Response) => {
    const result = await aiService.generateTaskDescription(req.tenant!.organizationId, req.body);
    sendSuccess(res, result);
  }),

  discussionSummary: asyncHandler(async (req: Request, res: Response) => {
    const result = await aiService.summarizeDiscussion(
      req.tenant!.organizationId,
      req.body.discussionId
    );
    sendSuccess(res, result);
  }),

  suggestPriority: asyncHandler(async (req: Request, res: Response) => {
    const result = await aiService.suggestTaskPriority(req.body);
    sendSuccess(res, result);
  }),

  delayInsights: asyncHandler(async (req: Request, res: Response) => {
    const result = await aiService.analyzeProjectDelays(
      req.tenant!.organizationId,
      req.body.projectId
    );
    sendSuccess(res, result);
  }),
};

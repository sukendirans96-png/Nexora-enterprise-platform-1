import { Request, Response } from 'express';
import { collaborationService } from '../services/collaboration.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

export const collaborationController = {
  listTeams: asyncHandler(async (req: Request, res: Response) => {
    const teams = await collaborationService.listTeams(req.tenant!.organizationId);
    sendSuccess(res, teams);
  }),

  createTeam: asyncHandler(async (req: Request, res: Response) => {
    const team = await collaborationService.createTeam(
      req.tenant!.organizationId,
      req.user!.userId,
      req.body
    );
    sendSuccess(res, team, 201, 'Team created');
  }),

  addTeamMember: asyncHandler(async (req: Request, res: Response) => {
    const member = await collaborationService.addTeamMember(
      req.tenant!.organizationId,
      req.params.id,
      req.body.userId,
      req.body.isLead
    );
    sendSuccess(res, member, 201, 'Team member added');
  }),

  removeTeamMember: asyncHandler(async (req: Request, res: Response) => {
    const result = await collaborationService.removeTeamMember(
      req.tenant!.organizationId,
      req.params.id,
      req.params.userId
    );
    sendSuccess(res, result, 200, 'Team member removed');
  }),

  listDiscussions: asyncHandler(async (req: Request, res: Response) => {
    const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : undefined;
    const teamId = typeof req.query.teamId === 'string' ? req.query.teamId : undefined;
    const discussions = await collaborationService.listDiscussions(
      req.tenant!.organizationId,
      projectId,
      teamId
    );
    sendSuccess(res, discussions);
  }),

  createDiscussion: asyncHandler(async (req: Request, res: Response) => {
    const discussion = await collaborationService.createDiscussion(
      req.tenant!.organizationId,
      req.user!.userId,
      req.body
    );
    sendSuccess(res, discussion, 201, 'Discussion started');
  }),

  replyDiscussion: asyncHandler(async (req: Request, res: Response) => {
    const actorName = `${req.user!.firstName} ${req.user!.lastName}`;
    const reply = await collaborationService.replyDiscussion(
      req.tenant!.organizationId,
      req.user!.userId,
      actorName,
      req.params.id,
      req.body.content
    );
    sendSuccess(res, reply, 201, 'Reply posted');
  }),

  listActivity: asyncHandler(async (req: Request, res: Response) => {
    const limit = Math.min(100, Number(req.query.limit) || 30);
    const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : undefined;
    const logs = await collaborationService.listActivityLogs(
      req.tenant!.organizationId,
      limit,
      projectId
    );
    sendSuccess(res, logs);
  }),
};

import { ProjectStatus } from '@prisma/client';
import { Request, Response } from 'express';
import { projectService } from '../services/project.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

export const projectController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { items, meta } = await projectService.list(req.tenant!.organizationId, {
      status: req.query.status as ProjectStatus | undefined,
      search: req.query.search as string | undefined,
      page: req.query.page,
      limit: req.query.limit,
    });
    sendSuccess(res, items, 200, undefined, meta);
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const project = await projectService.getById(req.tenant!.organizationId, req.params.id);
    sendSuccess(res, project);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const project = await projectService.create(
      req.tenant!.organizationId,
      req.user!.userId,
      req.body
    );
    sendSuccess(res, project, 201, 'Project created');
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const project = await projectService.update(
      req.tenant!.organizationId,
      req.user!.userId,
      req.params.id,
      req.body
    );
    sendSuccess(res, project, 200, 'Project updated');
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const result = await projectService.remove(
      req.tenant!.organizationId,
      req.user!.userId,
      req.params.id
    );
    sendSuccess(res, result, 200, 'Project deleted');
  }),

  addMember: asyncHandler(async (req: Request, res: Response) => {
    const member = await projectService.addMember(
      req.tenant!.organizationId,
      req.user!.userId,
      req.params.id,
      req.body.userId,
      req.body.role
    );
    sendSuccess(res, member, 201, 'Project member added');
  }),

  removeMember: asyncHandler(async (req: Request, res: Response) => {
    const result = await projectService.removeMember(
      req.tenant!.organizationId,
      req.params.id,
      req.params.userId
    );
    sendSuccess(res, result, 200, 'Project member removed');
  }),

  createMilestone: asyncHandler(async (req: Request, res: Response) => {
    const milestone = await projectService.createMilestone(
      req.tenant!.organizationId,
      req.user!.userId,
      req.params.id,
      req.body
    );
    sendSuccess(res, milestone, 201, 'Milestone created');
  }),

  updateMilestone: asyncHandler(async (req: Request, res: Response) => {
    const milestone = await projectService.updateMilestone(
      req.tenant!.organizationId,
      req.params.id,
      req.params.milestoneId,
      req.body
    );
    sendSuccess(res, milestone, 200, 'Milestone updated');
  }),
};

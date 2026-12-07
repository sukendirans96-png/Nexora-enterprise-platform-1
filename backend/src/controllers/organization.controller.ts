import { Request, Response } from 'express';
import { organizationService } from '../services/organization.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

export const organizationController = {
  listMine: asyncHandler(async (req: Request, res: Response) => {
    const orgs = await organizationService.listForUser(req.user!.userId);
    sendSuccess(res, orgs);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const org = await organizationService.createOrganization(req.user!.userId, req.body);
    sendSuccess(res, org, 201, 'Organization created');
  }),

  getCurrent: asyncHandler(async (req: Request, res: Response) => {
    const org = await organizationService.getCurrent(req.tenant!.organizationId);
    sendSuccess(res, org);
  }),

  updateCurrent: asyncHandler(async (req: Request, res: Response) => {
    const org = await organizationService.updateCurrent(
      req.tenant!.organizationId,
      req.user!.userId,
      req.body
    );
    sendSuccess(res, org, 200, 'Organization settings updated');
  }),

  listMembers: asyncHandler(async (req: Request, res: Response) => {
    const members = await organizationService.listMembers(req.tenant!.organizationId);
    sendSuccess(res, members);
  }),

  updateMember: asyncHandler(async (req: Request, res: Response) => {
    const member = await organizationService.updateMember(
      req.tenant!.organizationId,
      req.user!.userId,
      req.params.id,
      req.body
    );
    sendSuccess(res, member, 200, 'Member updated');
  }),

  removeMember: asyncHandler(async (req: Request, res: Response) => {
    const result = await organizationService.removeMember(
      req.tenant!.organizationId,
      req.user!.userId,
      req.params.id
    );
    sendSuccess(res, result, 200, 'Member removed');
  }),

  listDepartments: asyncHandler(async (req: Request, res: Response) => {
    const departments = await organizationService.listDepartments(req.tenant!.organizationId);
    sendSuccess(res, departments);
  }),

  createDepartment: asyncHandler(async (req: Request, res: Response) => {
    const dept = await organizationService.createDepartment(
      req.tenant!.organizationId,
      req.user!.userId,
      req.body
    );
    sendSuccess(res, dept, 201, 'Department created');
  }),

  deleteDepartment: asyncHandler(async (req: Request, res: Response) => {
    const result = await organizationService.deleteDepartment(
      req.tenant!.organizationId,
      req.params.id
    );
    sendSuccess(res, result, 200, 'Department deleted');
  }),

  listInvitations: asyncHandler(async (req: Request, res: Response) => {
    const invitations = await organizationService.listInvitations(req.tenant!.organizationId);
    sendSuccess(res, invitations);
  }),

  inviteMember: asyncHandler(async (req: Request, res: Response) => {
    const actorName = `${req.user!.firstName} ${req.user!.lastName}`;
    const invitation = await organizationService.inviteMember(
      req.tenant!.organizationId,
      req.user!.userId,
      actorName,
      req.body
    );
    sendSuccess(res, invitation, 201, 'Invitation sent');
  }),

  revokeInvitation: asyncHandler(async (req: Request, res: Response) => {
    const result = await organizationService.revokeInvitation(
      req.tenant!.organizationId,
      req.params.id
    );
    sendSuccess(res, result, 200, 'Invitation revoked');
  }),

  acceptInvitation: asyncHandler(async (req: Request, res: Response) => {
    const result = await organizationService.acceptInvitation(
      req.user!.userId,
      req.user!.email,
      req.body.token
    );
    sendSuccess(res, result, 200, 'Invitation accepted');
  }),
};

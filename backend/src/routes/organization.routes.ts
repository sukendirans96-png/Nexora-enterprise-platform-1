import { Role } from '@prisma/client';
import { Router } from 'express';
import { organizationController } from '../controllers/organization.controller';
import { authenticate } from '../middleware/authenticate';
import { requireMinRole } from '../middleware/authorize';
import { requireTenant } from '../middleware/tenant';
import { validate } from '../middleware/validate';
import { uuidParamSchema } from '../validators/common.validator';
import {
  acceptInvitationSchema,
  createDepartmentSchema,
  createOrganizationSchema,
  inviteMemberSchema,
  updateMemberRoleSchema,
  updateOrganizationSchema,
} from '../validators/organization.validator';

const router = Router();

router.use(authenticate);

router.get('/', organizationController.listMine);
router.post('/', validate({ body: createOrganizationSchema }), organizationController.create);
router.post(
  '/accept-invitation',
  validate({ body: acceptInvitationSchema }),
  organizationController.acceptInvitation
);

router.get('/current', requireTenant, organizationController.getCurrent);
router.patch(
  '/current',
  requireTenant,
  requireMinRole(Role.ORG_ADMIN),
  validate({ body: updateOrganizationSchema }),
  organizationController.updateCurrent
);

router.get('/members', requireTenant, organizationController.listMembers);
router.patch(
  '/members/:id',
  requireTenant,
  requireMinRole(Role.ORG_ADMIN),
  validate({ params: uuidParamSchema, body: updateMemberRoleSchema }),
  organizationController.updateMember
);
router.delete(
  '/members/:id',
  requireTenant,
  requireMinRole(Role.ORG_ADMIN),
  validate({ params: uuidParamSchema }),
  organizationController.removeMember
);

router.get('/departments', requireTenant, organizationController.listDepartments);
router.post(
  '/departments',
  requireTenant,
  requireMinRole(Role.ORG_ADMIN),
  validate({ body: createDepartmentSchema }),
  organizationController.createDepartment
);
router.delete(
  '/departments/:id',
  requireTenant,
  requireMinRole(Role.ORG_ADMIN),
  validate({ params: uuidParamSchema }),
  organizationController.deleteDepartment
);

router.get(
  '/invitations',
  requireTenant,
  requireMinRole(Role.ORG_ADMIN),
  organizationController.listInvitations
);
router.post(
  '/invitations',
  requireTenant,
  requireMinRole(Role.ORG_ADMIN),
  validate({ body: inviteMemberSchema }),
  organizationController.inviteMember
);
router.delete(
  '/invitations/:id',
  requireTenant,
  requireMinRole(Role.ORG_ADMIN),
  validate({ params: uuidParamSchema }),
  organizationController.revokeInvitation
);

export default router;

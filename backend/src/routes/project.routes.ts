import { Role } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { projectController } from '../controllers/project.controller';
import { authenticate } from '../middleware/authenticate';
import { requireMinRole } from '../middleware/authorize';
import { requireTenant } from '../middleware/tenant';
import { validate } from '../middleware/validate';
import { uuidParamSchema } from '../validators/common.validator';
import {
  addProjectMemberSchema,
  createMilestoneSchema,
  createProjectSchema,
  updateMilestoneSchema,
  updateProjectSchema,
} from '../validators/project.validator';

const router = Router();
const memberParamSchema = z.object({ id: z.string().uuid(), userId: z.string().uuid() });
const milestoneParamSchema = z.object({ id: z.string().uuid(), milestoneId: z.string().uuid() });

router.use(authenticate, requireTenant);

router.get('/', projectController.list);
router.get('/:id', validate({ params: uuidParamSchema }), projectController.getById);

router.post(
  '/',
  requireMinRole(Role.PROJECT_MANAGER),
  validate({ body: createProjectSchema }),
  projectController.create
);
router.patch(
  '/:id',
  requireMinRole(Role.PROJECT_MANAGER),
  validate({ params: uuidParamSchema, body: updateProjectSchema }),
  projectController.update
);
router.delete(
  '/:id',
  requireMinRole(Role.ORG_ADMIN),
  validate({ params: uuidParamSchema }),
  projectController.remove
);

router.post(
  '/:id/members',
  requireMinRole(Role.PROJECT_MANAGER),
  validate({ params: uuidParamSchema, body: addProjectMemberSchema }),
  projectController.addMember
);
router.delete(
  '/:id/members/:userId',
  requireMinRole(Role.PROJECT_MANAGER),
  validate({ params: memberParamSchema }),
  projectController.removeMember
);

router.post(
  '/:id/milestones',
  requireMinRole(Role.PROJECT_MANAGER),
  validate({ params: uuidParamSchema, body: createMilestoneSchema }),
  projectController.createMilestone
);
router.patch(
  '/:id/milestones/:milestoneId',
  requireMinRole(Role.PROJECT_MANAGER),
  validate({ params: milestoneParamSchema, body: updateMilestoneSchema }),
  projectController.updateMilestone
);

export default router;

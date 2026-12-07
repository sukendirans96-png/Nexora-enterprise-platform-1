import { Role } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { collaborationController } from '../controllers/collaboration.controller';
import { authenticate } from '../middleware/authenticate';
import { requireMinRole } from '../middleware/authorize';
import { requireTenant } from '../middleware/tenant';
import { validate } from '../middleware/validate';
import {
  addTeamMemberSchema,
  createCommentSchema,
  createDiscussionSchema,
  createTeamSchema,
} from '../validators/collaboration.validator';
import { uuidParamSchema } from '../validators/common.validator';

const router = Router();
const teamMemberParamSchema = z.object({ id: z.string().uuid(), userId: z.string().uuid() });

router.use(authenticate, requireTenant);

router.get('/teams', collaborationController.listTeams);
router.post(
  '/teams',
  requireMinRole(Role.TEAM_LEADER),
  validate({ body: createTeamSchema }),
  collaborationController.createTeam
);
router.post(
  '/teams/:id/members',
  requireMinRole(Role.TEAM_LEADER),
  validate({ params: uuidParamSchema, body: addTeamMemberSchema }),
  collaborationController.addTeamMember
);
router.delete(
  '/teams/:id/members/:userId',
  requireMinRole(Role.TEAM_LEADER),
  validate({ params: teamMemberParamSchema }),
  collaborationController.removeTeamMember
);

router.get('/discussions', collaborationController.listDiscussions);
router.post(
  '/discussions',
  validate({ body: createDiscussionSchema }),
  collaborationController.createDiscussion
);
router.post(
  '/discussions/:id/replies',
  validate({ params: uuidParamSchema, body: createCommentSchema }),
  collaborationController.replyDiscussion
);

router.get('/activity', collaborationController.listActivity);

export default router;

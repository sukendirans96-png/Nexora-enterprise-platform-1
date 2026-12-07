import { Role } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { uploadMiddleware } from '../config/multer';
import { taskController } from '../controllers/task.controller';
import { authenticate } from '../middleware/authenticate';
import { requireMinRole } from '../middleware/authorize';
import { requireTenant } from '../middleware/tenant';
import { validate } from '../middleware/validate';
import { createCommentSchema } from '../validators/collaboration.validator';
import { uuidParamSchema } from '../validators/common.validator';
import {
  addDependencySchema,
  createSubtaskSchema,
  createTaskSchema,
  moveTaskSchema,
  taskFilterQuerySchema,
  updateSubtaskSchema,
  updateTaskSchema,
} from '../validators/task.validator';

const router = Router();
const subtaskParamSchema = z.object({ id: z.string().uuid(), subtaskId: z.string().uuid() });
const depParamSchema = z.object({ id: z.string().uuid(), dependencyId: z.string().uuid() });

router.use(authenticate, requireTenant);

router.get('/', validate({ query: taskFilterQuerySchema }), taskController.list);
router.get('/kanban', taskController.kanban);
router.get('/:id', validate({ params: uuidParamSchema }), taskController.getById);

router.post('/', validate({ body: createTaskSchema }), taskController.create);
router.patch('/:id', validate({ params: uuidParamSchema, body: updateTaskSchema }), taskController.update);
router.patch('/:id/move', validate({ params: uuidParamSchema, body: moveTaskSchema }), taskController.move);
router.delete(
  '/:id',
  requireMinRole(Role.TEAM_LEADER),
  validate({ params: uuidParamSchema }),
  taskController.remove
);

router.post(
  '/:id/subtasks',
  validate({ params: uuidParamSchema, body: createSubtaskSchema }),
  taskController.addSubtask
);
router.patch(
  '/:id/subtasks/:subtaskId',
  validate({ params: subtaskParamSchema, body: updateSubtaskSchema }),
  taskController.updateSubtask
);
router.delete(
  '/:id/subtasks/:subtaskId',
  validate({ params: subtaskParamSchema }),
  taskController.deleteSubtask
);

router.post(
  '/:id/dependencies',
  requireMinRole(Role.TEAM_LEADER),
  validate({ params: uuidParamSchema, body: addDependencySchema }),
  taskController.addDependency
);
router.delete(
  '/:id/dependencies/:dependencyId',
  requireMinRole(Role.TEAM_LEADER),
  validate({ params: depParamSchema }),
  taskController.removeDependency
);

router.post(
  '/:id/comments',
  validate({ params: uuidParamSchema, body: createCommentSchema }),
  taskController.addComment
);

router.post(
  '/:id/attachments',
  validate({ params: uuidParamSchema }),
  uploadMiddleware.single('file'),
  taskController.uploadAttachment
);

export default router;

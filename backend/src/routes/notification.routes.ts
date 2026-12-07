import { Router } from 'express';
import { notificationController } from '../controllers/notification.controller';
import { authenticate } from '../middleware/authenticate';
import { requireTenant } from '../middleware/tenant';
import { validate } from '../middleware/validate';
import { uuidParamSchema } from '../validators/common.validator';

const router = Router();

router.use(authenticate, requireTenant);

router.get('/', notificationController.list);
router.patch('/read-all', notificationController.markAllRead);
router.patch('/:id/read', validate({ params: uuidParamSchema }), notificationController.markRead);

export default router;

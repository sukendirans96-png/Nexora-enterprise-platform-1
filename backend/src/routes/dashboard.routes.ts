import { Router } from 'express';
import { dashboardController } from '../controllers/dashboard.controller';
import { authenticate } from '../middleware/authenticate';
import { requireTenant } from '../middleware/tenant';

const router = Router();

router.use(authenticate, requireTenant);
router.get('/metrics', dashboardController.getMetrics);

export default router;

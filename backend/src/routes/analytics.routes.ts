import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller';
import { authenticate } from '../middleware/authenticate';
import { requireTenant } from '../middleware/tenant';

const router = Router();

router.use(authenticate, requireTenant);

router.get('/overview', analyticsController.getOverview);
router.get('/export/csv', analyticsController.exportCsv);
router.get('/export/pdf', analyticsController.exportPdf);

export default router;

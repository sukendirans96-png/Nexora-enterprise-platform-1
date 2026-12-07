import { Router } from 'express';
import { aiController } from '../controllers/ai.controller';
import { authenticate } from '../middleware/authenticate';
import { requireTenant } from '../middleware/tenant';
import { validate } from '../middleware/validate';
import {
  delayInsightsAiSchema,
  discussionSummaryAiSchema,
  projectSummaryAiSchema,
  taskDescriptionAiSchema,
  taskPriorityAiSchema,
} from '../validators/ai.validator';

const router = Router();

router.use(authenticate, requireTenant);

router.get('/status', aiController.status);
router.post('/project-summary', validate({ body: projectSummaryAiSchema }), aiController.projectSummary);
router.post('/task-description', validate({ body: taskDescriptionAiSchema }), aiController.taskDescription);
router.post('/discussion-summary', validate({ body: discussionSummaryAiSchema }), aiController.discussionSummary);
router.post('/suggest-priority', validate({ body: taskPriorityAiSchema }), aiController.suggestPriority);
router.post('/delay-insights', validate({ body: delayInsightsAiSchema }), aiController.delayInsights);

export default router;

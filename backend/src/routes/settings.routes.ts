import { Router } from 'express';
import { uploadMiddleware } from '../config/multer';
import { settingsController } from '../controllers/settings.controller';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { uuidParamSchema } from '../validators/common.validator';
import {
  changePasswordSchema,
  updatePreferencesSchema,
  updateProfileSchema,
} from '../validators/settings.validator';

const router = Router();

router.use(authenticate);

router.get('/', settingsController.getSettings);
router.patch('/profile', validate({ body: updateProfileSchema }), settingsController.updateProfile);
router.post('/avatar', uploadMiddleware.single('avatar'), settingsController.uploadAvatar);
router.post('/password', validate({ body: changePasswordSchema }), settingsController.changePassword);
router.patch('/preferences', validate({ body: updatePreferencesSchema }), settingsController.updatePreferences);
router.delete('/sessions/:id', validate({ params: uuidParamSchema }), settingsController.revokeSession);

export default router;

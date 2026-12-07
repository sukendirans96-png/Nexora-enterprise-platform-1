import { Request, Response } from 'express';
import { settingsService } from '../services/settings.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

export const settingsController = {
  getSettings: asyncHandler(async (req: Request, res: Response) => {
    const data = await settingsService.getSettings(req.user!.userId);
    sendSuccess(res, data);
  }),

  updateProfile: asyncHandler(async (req: Request, res: Response) => {
    const user = await settingsService.updateProfile(req.user!.userId, req.body);
    sendSuccess(res, user, 200, 'Profile updated');
  }),

  uploadAvatar: asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      throw new AppError(400, 'MISSING_FILE', 'Profile image file is required');
    }
    const user = await settingsService.updateAvatar(req.user!.userId, req.file);
    sendSuccess(res, user, 200, 'Profile image updated');
  }),

  changePassword: asyncHandler(async (req: Request, res: Response) => {
    const result = await settingsService.changePassword(
      req.user!.userId,
      req.body.currentPassword,
      req.body.newPassword
    );
    sendSuccess(res, result, 200, 'Password changed successfully');
  }),

  updatePreferences: asyncHandler(async (req: Request, res: Response) => {
    const preferences = await settingsService.updatePreferences(req.user!.userId, req.body);
    sendSuccess(res, preferences, 200, 'Preferences updated');
  }),

  revokeSession: asyncHandler(async (req: Request, res: Response) => {
    const result = await settingsService.revokeSession(req.user!.userId, req.params.id);
    sendSuccess(res, result, 200, 'Session revoked');
  }),
};

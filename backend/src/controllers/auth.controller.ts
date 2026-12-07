import { Request, Response } from 'express';
import { env } from '../config/env';
import { userRepository } from '../repositories/user.repository';
import { authService } from '../services/auth.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

const REFRESH_COOKIE_NAME = 'nexora_refresh_token';

function setRefreshCookie(res: Response, refreshToken: string): void {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/v1/auth',
  });
}

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setRefreshCookie(res, result.refreshToken);
    sendSuccess(res, result, 201, 'Account registered successfully');
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body.email, req.body.password, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setRefreshCookie(res, result.refreshToken);
    sendSuccess(res, result, 200, 'Login successful');
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const rawToken =
      (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) || req.body.refreshToken;
    if (!rawToken) {
      throw new AppError(401, 'MISSING_REFRESH_TOKEN', 'Refresh token is required');
    }

    const result = await authService.refresh(rawToken, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setRefreshCookie(res, result.refreshToken);
    sendSuccess(res, result, 200, 'Session refreshed');
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    const rawToken =
      (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) || req.body?.refreshToken;
    await authService.logout(rawToken);
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
    sendSuccess(res, { loggedOut: true }, 200, 'Logged out successfully');
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    const profile = await userRepository.findById(req.user!.userId);
    if (!profile) {
      throw new AppError(404, 'NOT_FOUND', 'User profile not found');
    }
    sendSuccess(res, profile);
  }),

  forgotPassword: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.forgotPassword(req.body.email);
    sendSuccess(res, result, 200, 'If that email exists, password reset instructions have been sent.');
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.resetPassword(req.body.token, req.body.password);
    sendSuccess(res, result, 200, 'Password reset successful');
  }),

  verifyEmail: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.verifyEmail(req.body.token);
    sendSuccess(res, result, 200, 'Email address verified');
  }),

  resendVerification: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.resendVerification(req.user!.userId);
    sendSuccess(res, result, 200, 'Verification email processed');
  }),
};

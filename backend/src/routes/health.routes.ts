import { Router } from 'express';
import { prisma } from '../config/database';
import { isRedisAvailable } from '../config/redis';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    let database = 'disconnected';
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch {
      database = 'disconnected';
    }

    sendSuccess(res, {
      status: database === 'connected' ? 'healthy' : 'degraded',
      service: 'nexora-backend',
      timestamp: new Date().toISOString(),
      dependencies: {
        database,
        redis: isRedisAvailable() ? 'connected' : 'standby',
      },
    });
  })
);

export default router;

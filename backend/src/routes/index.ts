import { Router } from 'express';
import aiRoutes from './ai.routes';
import analyticsRoutes from './analytics.routes';
import authRoutes from './auth.routes';
import collaborationRoutes from './collaboration.routes';
import dashboardRoutes from './dashboard.routes';
import healthRoutes from './health.routes';
import notificationRoutes from './notification.routes';
import organizationRoutes from './organization.routes';
import projectRoutes from './project.routes';
import settingsRoutes from './settings.routes';
import taskRoutes from './task.routes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/organizations', organizationRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/projects', projectRoutes);
router.use('/tasks', taskRoutes);
router.use('/collaboration', collaborationRoutes);
router.use('/notifications', notificationRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/settings', settingsRoutes);
router.use('/ai', aiRoutes);

export default router;

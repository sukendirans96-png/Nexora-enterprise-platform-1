import { NotificationType, TaskStatus } from '@prisma/client';
import { Worker } from 'bullmq';
import { prisma } from '../config/database';
import { logger } from '../config/logger';
import { getRedisClient } from '../config/redis';
import { emailService } from '../services/email.service';
import { notificationService } from '../services/notification.service';
import { DeadlineScanJobPayload, EmailJobPayload, getDeadlineQueue } from './queues';

let emailWorker: Worker<EmailJobPayload> | null = null;
let deadlineWorker: Worker<DeadlineScanJobPayload> | null = null;
let deadlineInterval: NodeJS.Timeout | null = null;

export async function runDeadlineReminderScan(): Promise<number> {
  const now = new Date();
  const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const upcomingTasks = await prisma.task.findMany({
    where: {
      status: { not: TaskStatus.COMPLETED },
      assigneeId: { not: null },
      dueDate: { gte: now, lte: in24Hours },
    },
    include: {
      project: { select: { id: true, name: true } },
    },
  });

  let created = 0;
  for (const task of upcomingTasks) {
    if (!task.assigneeId) continue;

    const alreadyNotified = await prisma.notification.findFirst({
      where: {
        userId: task.assigneeId,
        type: NotificationType.DEADLINE_UPCOMING,
        createdAt: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
        metadata: {
          path: ['taskId'],
          equals: task.id,
        },
      },
    });

    if (!alreadyNotified) {
      await notificationService.notify({
        organizationId: task.organizationId,
        userId: task.assigneeId,
        type: NotificationType.DEADLINE_UPCOMING,
        title: `Upcoming Deadline: ${task.code}`,
        message: `Task "${task.title}" in ${task.project.name} is due within 24 hours.`,
        link: '/tasks',
        metadata: { taskId: task.id },
      });
      created += 1;
    }
  }

  return created;
}

export function initWorkers(): void {
  const redis = getRedisClient();
  if (!redis) return;

  emailWorker = new Worker<EmailJobPayload>(
    'nexora-email',
    async (job) => {
      await emailService.deliverImmediate(job.data);
    },
    { connection: redis }
  );

  deadlineWorker = new Worker<DeadlineScanJobPayload>(
    'nexora-deadline-reminders',
    async () => {
      const count = await runDeadlineReminderScan();
      if (count > 0) {
        logger.info('Deadline reminder scan dispatched notifications', { count });
      }
    },
    { connection: redis }
  );

  emailWorker.on('failed', (job, err) => {
    logger.error('Email job failed', { jobId: job?.id, error: err.message });
  });

  deadlineWorker.on('failed', (job, err) => {
    logger.error('Deadline scan job failed', { jobId: job?.id, error: err.message });
  });

  deadlineInterval = setInterval(() => {
    const queue = getDeadlineQueue();
    if (queue) {
      void queue.add('scan', { triggeredAt: new Date().toISOString() });
    }
  }, 60 * 60 * 1000);
}

export async function shutdownWorkers(): Promise<void> {
  if (deadlineInterval) {
    clearInterval(deadlineInterval);
    deadlineInterval = null;
  }
  await Promise.all([
    emailWorker?.close().catch(() => undefined),
    deadlineWorker?.close().catch(() => undefined),
  ]);
}

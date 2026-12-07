import { Queue } from 'bullmq';
import { getRedisClient, isRedisAvailable } from '../config/redis';
import { logger } from '../config/logger';

export interface EmailJobPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface DeadlineScanJobPayload {
  triggeredAt: string;
}

let emailQueue: Queue<EmailJobPayload> | null = null;
let deadlineQueue: Queue<DeadlineScanJobPayload> | null = null;

export function initQueues(): void {
  const redis = getRedisClient();
  if (!redis) {
    logger.info('BullMQ queues disabled (Redis disabled or test mode)');
    return;
  }

  emailQueue = new Queue<EmailJobPayload>('nexora-email', {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 200,
    },
  });

  deadlineQueue = new Queue<DeadlineScanJobPayload>('nexora-deadline-reminders', {
    connection: redis,
    defaultJobOptions: {
      attempts: 2,
      removeOnComplete: 50,
    },
  });
}

export function getEmailQueue(): Queue<EmailJobPayload> | null {
  return isRedisAvailable() ? emailQueue : null;
}

export function getDeadlineQueue(): Queue<DeadlineScanJobPayload> | null {
  return isRedisAvailable() ? deadlineQueue : null;
}

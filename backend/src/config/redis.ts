import Redis from 'ioredis';
import { env } from './env';
import { logger } from './logger';

let redisClient: Redis | null = null;
let redisAvailable = false;

export function getRedisClient(): Redis | null {
  if (!env.REDIS_ENABLED || env.NODE_ENV === 'test') {
    return null;
  }

  if (!redisClient) {
    redisClient = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      lazyConnect: true,
      retryStrategy(times: number) {
        if (times > 5) {
          return null;
        }
        return Math.min(times * 250, 2000);
      },
    });

    redisClient.on('ready', () => {
      redisAvailable = true;
      logger.info('Redis connection ready');
    });

    redisClient.on('error', (err: Error) => {
      redisAvailable = false;
      logger.warn('Redis unavailable; falling back to direct execution', { error: err.message });
    });

    redisClient.on('close', () => {
      redisAvailable = false;
    });
  }

  return redisClient;
}

export function isRedisAvailable(): boolean {
  return redisAvailable;
}

export async function connectRedis(): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    await client.connect();
  } catch (error) {
    logger.warn('Initial Redis connection failed; continuing without Redis queue acceleration', {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit().catch(() => undefined);
    redisClient = null;
    redisAvailable = false;
  }
}

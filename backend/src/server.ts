import http from 'http';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';
import { logger } from './config/logger';
import { connectRedis, disconnectRedis } from './config/redis';
import { initQueues } from './jobs/queues';
import { initWorkers, shutdownWorkers } from './jobs/workers';
import { initSocketServer } from './sockets';

async function bootstrap(): Promise<void> {
  await connectDatabase();
  await connectRedis();

  const app = createApp();
  const httpServer = http.createServer(app);

  initSocketServer(httpServer);
  initQueues();
  initWorkers();

  httpServer.listen(env.PORT, () => {
    logger.info(`NEXORA backend server listening on port ${env.PORT}`, {
      env: env.NODE_ENV,
      apiUrl: env.API_URL,
    });
  });

  const gracefulShutdown = async (signal: string) => {
    logger.info(`Received ${signal}; shutting down gracefully...`);
    httpServer.close(async () => {
      await shutdownWorkers();
      await disconnectRedis();
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => void gracefulShutdown('SIGINT'));
}

bootstrap().catch((error) => {
  logger.error('Failed to bootstrap NEXORA server', {
    error: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});

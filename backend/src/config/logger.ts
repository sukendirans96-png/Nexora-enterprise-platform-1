import { env } from './env';

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogMetadata {
  [key: string]: unknown;
}

function formatMessage(level: LogLevel, message: string, meta?: LogMetadata): string {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    service: 'nexora-backend',
    message,
    ...(meta ?? {}),
  };
  return JSON.stringify(payload);
}

export const logger = {
  info(message: string, meta?: LogMetadata): void {
    if (env.NODE_ENV !== 'test') {
      console.info(formatMessage('info', message, meta));
    }
  },
  warn(message: string, meta?: LogMetadata): void {
    console.warn(formatMessage('warn', message, meta));
  },
  error(message: string, meta?: LogMetadata): void {
    console.error(formatMessage('error', message, meta));
  },
  debug(message: string, meta?: LogMetadata): void {
    if (env.NODE_ENV === 'development') {
      console.debug(formatMessage('debug', message, meta));
    }
  },
};

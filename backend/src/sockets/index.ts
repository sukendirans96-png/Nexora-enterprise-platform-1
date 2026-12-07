import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { prisma } from '../config/database';
import { verifyAccessToken } from '../utils/jwt';
import { registerSocketHandlers } from './handlers';

let ioInstance: SocketIOServer | null = null;

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim());

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.use(async (socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        socket.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        next(new Error('Unauthorized: Missing access token'));
        return;
      }

      const payload = verifyAccessToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, firstName: true, lastName: true, isActive: true },
      });

      if (!user || !user.isActive) {
        next(new Error('Unauthorized: Inactive user'));
        return;
      }

      socket.data.user = user;
      next();
    } catch {
      next(new Error('Unauthorized: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    registerSocketHandlers(io, socket);
  });

  ioInstance = io;
  logger.info('Socket.IO server initialized');
  return io;
}

export function getSocketServer(): SocketIOServer | null {
  return ioInstance;
}

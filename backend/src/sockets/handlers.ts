import { Server as SocketIOServer, Socket } from 'socket.io';
import { prisma } from '../config/database';
import { logger } from '../config/logger';

export function registerSocketHandlers(_io: SocketIOServer, socket: Socket): void {
  const user = socket.data.user as { id: string; email: string } | undefined;
  if (!user) return;

  // Join personal notification channel
  socket.join(`user:${user.id}`);

  socket.on('join:organization', async (organizationId: string) => {
    if (!organizationId) return;
    const membership = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId,
          userId: user.id,
        },
      },
    });
    if (membership) {
      socket.join(`org:${organizationId}`);
      socket.emit('joined:organization', { organizationId });
    }
  });

  socket.on('join:project', async (payload: { organizationId: string; projectId: string }) => {
    if (!payload?.organizationId || !payload?.projectId) return;
    const membership = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId: payload.organizationId,
          userId: user.id,
        },
      },
    });
    if (!membership) return;

    const project = await prisma.project.findFirst({
      where: { id: payload.projectId, organizationId: payload.organizationId },
      select: { id: true },
    });
    if (project) {
      socket.join(`project:${payload.projectId}`);
    }
  });

  socket.on('leave:project', (projectId: string) => {
    if (projectId) {
      socket.leave(`project:${projectId}`);
    }
  });

  socket.on('disconnect', () => {
    logger.debug('Socket disconnected', { userId: user.id, socketId: socket.id });
  });
}

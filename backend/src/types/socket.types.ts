export interface SocketNotificationEvent {
  id: string;
  title: string;
  message: string;
  type: string;
  link?: string | null;
  createdAt: string;
}

export interface SocketTaskEvent {
  organizationId: string;
  projectId: string;
  taskId: string;
  action: 'CREATED' | 'UPDATED' | 'MOVED' | 'DELETED';
  actorId: string;
}

export interface SocketCommentEvent {
  organizationId: string;
  projectId?: string;
  taskId?: string;
  discussionId?: string;
  commentId: string;
}

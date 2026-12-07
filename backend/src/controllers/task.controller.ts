import { Request, Response } from 'express';
import { taskService } from '../services/task.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

export const taskController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const q = req.query as {
      projectId?: string;
      assigneeId?: string;
      status?: 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'COMPLETED';
      priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      overdue?: boolean;
      search?: string;
      sortBy?: 'createdAt' | 'dueDate' | 'priority' | 'status' | 'title' | 'position';
      sortOrder?: 'asc' | 'desc';
      page?: unknown;
      limit?: unknown;
    };
    const { items, meta } = await taskService.list(req.tenant!.organizationId, q);
    sendSuccess(res, items, 200, undefined, meta);
  }),

  kanban: asyncHandler(async (req: Request, res: Response) => {
    const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : undefined;
    const board = await taskService.getKanbanBoard(req.tenant!.organizationId, projectId);
    sendSuccess(res, board);
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const task = await taskService.getById(req.tenant!.organizationId, req.params.id);
    sendSuccess(res, task);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const task = await taskService.create(req.tenant!.organizationId, req.user!.userId, req.body);
    sendSuccess(res, task, 201, 'Task created');
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const task = await taskService.update(
      req.tenant!.organizationId,
      req.user!.userId,
      req.params.id,
      req.body
    );
    sendSuccess(res, task, 200, 'Task updated');
  }),

  move: asyncHandler(async (req: Request, res: Response) => {
    const task = await taskService.moveKanbanTask(
      req.tenant!.organizationId,
      req.user!.userId,
      req.params.id,
      req.body.status,
      req.body.position
    );
    sendSuccess(res, task, 200, 'Task moved');
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const result = await taskService.remove(
      req.tenant!.organizationId,
      req.user!.userId,
      req.params.id
    );
    sendSuccess(res, result, 200, 'Task deleted');
  }),

  addSubtask: asyncHandler(async (req: Request, res: Response) => {
    const subtask = await taskService.addSubtask(
      req.tenant!.organizationId,
      req.params.id,
      req.body.title
    );
    sendSuccess(res, subtask, 201, 'Subtask added');
  }),

  updateSubtask: asyncHandler(async (req: Request, res: Response) => {
    const subtask = await taskService.updateSubtask(
      req.tenant!.organizationId,
      req.params.id,
      req.params.subtaskId,
      req.body
    );
    sendSuccess(res, subtask, 200, 'Subtask updated');
  }),

  deleteSubtask: asyncHandler(async (req: Request, res: Response) => {
    const result = await taskService.deleteSubtask(
      req.tenant!.organizationId,
      req.params.id,
      req.params.subtaskId
    );
    sendSuccess(res, result, 200, 'Subtask deleted');
  }),

  addDependency: asyncHandler(async (req: Request, res: Response) => {
    const dep = await taskService.addDependency(
      req.tenant!.organizationId,
      req.params.id,
      req.body.dependsOnId
    );
    sendSuccess(res, dep, 201, 'Dependency linked');
  }),

  removeDependency: asyncHandler(async (req: Request, res: Response) => {
    const result = await taskService.removeDependency(
      req.tenant!.organizationId,
      req.params.id,
      req.params.dependencyId
    );
    sendSuccess(res, result, 200, 'Dependency removed');
  }),

  addComment: asyncHandler(async (req: Request, res: Response) => {
    const actorName = `${req.user!.firstName} ${req.user!.lastName}`;
    const comment = await taskService.addComment(
      req.tenant!.organizationId,
      req.user!.userId,
      actorName,
      req.params.id,
      req.body.content
    );
    sendSuccess(res, comment, 201, 'Comment posted');
  }),

  uploadAttachment: asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      throw new AppError(400, 'MISSING_FILE', 'Attachment file is required');
    }
    const attachment = await taskService.addAttachment(
      req.tenant!.organizationId,
      req.user!.userId,
      req.params.id,
      req.file
    );
    sendSuccess(res, attachment, 201, 'Attachment uploaded');
  }),
};

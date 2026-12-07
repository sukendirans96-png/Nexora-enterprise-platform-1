import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Columns3, GripVertical, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { projectService, taskService } from '../../services';
import type { KanbanBoardData, Task, TaskStatus } from '../../types';
import { extractApiError, formatDate } from '../../utils';
import { Avatar } from '../../components/common/Avatar';
import { Badge, priorityToTone } from '../../components/common/Badge';
import { Select } from '../../components/common/FormFields';
import { LoadingSkeleton } from '../../components/common/StateViews';

const COLUMNS: Array<{ status: TaskStatus; title: string; dotColor: string }> = [
  { status: 'BACKLOG', title: 'Backlog', dotColor: 'bg-[#8E95B8]' },
  { status: 'TODO', title: 'To Do', dotColor: 'bg-[#F59E0B]' },
  { status: 'IN_PROGRESS', title: 'In Progress', dotColor: 'bg-[#2078CF]' },
  { status: 'IN_REVIEW', title: 'In Review', dotColor: 'bg-[#8B7CF6]' },
  { status: 'COMPLETED', title: 'Completed', dotColor: 'bg-[#6B9071]' },
];

export const KanbanPage: React.FC = () => {
  const { activeOrganization } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const { data: projectsRes } = useQuery({
    queryKey: ['projects', 'kanban-filter', activeOrganization?.id],
    queryFn: () => projectService.list({ limit: 50 }),
    enabled: Boolean(activeOrganization?.id),
  });

  const { data: board, isLoading } = useQuery({
    queryKey: ['kanban', activeOrganization?.id, selectedProjectId],
    queryFn: () => taskService.getKanban(selectedProjectId || undefined),
    enabled: Boolean(activeOrganization?.id),
  });

  const moveMutation = useMutation({
    mutationFn: ({ taskId, status, position }: { taskId: string; status: TaskStatus; position: number }) =>
      taskService.move(taskId, status, position),
    onMutate: async ({ taskId, status, position }) => {
      const key = ['kanban', activeOrganization?.id, selectedProjectId];
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<KanbanBoardData>(key);

      if (previous) {
        const next: KanbanBoardData = {
          BACKLOG: [...previous.BACKLOG],
          TODO: [...previous.TODO],
          IN_PROGRESS: [...previous.IN_PROGRESS],
          IN_REVIEW: [...previous.IN_REVIEW],
          COMPLETED: [...previous.COMPLETED],
        };

        let movedItem: Task | undefined;
        for (const col of Object.keys(next) as TaskStatus[]) {
          const idx = next[col].findIndex((t) => t.id === taskId);
          if (idx !== -1) {
            [movedItem] = next[col].splice(idx, 1);
            break;
          }
        }

        if (movedItem) {
          const updatedItem: Task = { ...movedItem, status };
          next[status].splice(Math.min(position, next[status].length), 0, updatedItem);
          queryClient.setQueryData(key, next);
        }
      }

      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ['kanban', activeOrganization?.id, selectedProjectId],
          context.previous
        );
      }
      showToast(extractApiError(err, 'Failed to move task'), 'error');
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['kanban'] });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const handleDropOnColumn = (targetStatus: TaskStatus) => {
    setDragOverColumn(null);
    if (!draggedTask) return;
    if (draggedTask.status === targetStatus) {
      setDraggedTask(null);
      return;
    }
    const targetCount = board?.[targetStatus]?.length ?? 0;
    moveMutation.mutate({
      taskId: draggedTask.id,
      status: targetStatus,
      position: targetCount,
    });
    setDraggedTask(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-nexora-text-primary flex items-center gap-2">
            <Columns3 className="h-6 w-6 text-[#8B7CF6]" /> Kanban Board
          </h1>
          <p className="text-sm text-nexora-text-muted">
            Drag and drop tasks across workflow stages with real-time database persistence.
          </p>
        </div>
        <Select
          value={selectedProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
          className="sm:w-64"
          options={[
            { label: 'All Organization Projects', value: '' },
            ...(projectsRes?.data ?? []).map((p) => ({ label: `[${p.key}] ${p.name}`, value: p.id })),
          ]}
        />
      </div>

      {isLoading || !board ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="grid gap-4 overflow-x-auto pb-4 md:grid-cols-3 xl:grid-cols-5">
          {COLUMNS.map((col) => {
            const items = board[col.status] ?? [];
            const isOver = dragOverColumn === col.status;

            return (
              <div
                key={col.status}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverColumn(col.status);
                }}
                onDragLeave={() => setDragOverColumn(null)}
                onDrop={() => handleDropOnColumn(col.status)}
                className={`flex min-h-[480px] flex-col rounded-2xl border p-3 transition-colors ${
                  isOver
                    ? 'border-[#8B7CF6] bg-[#5046E5]/10'
                    : 'border-nexora-border bg-nexora-surface/75'
                }`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${col.dotColor}`} />
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-nexora-text-primary">
                      {col.title}
                    </h2>
                  </div>
                  <span className="rounded-full bg-nexora-elevated px-2 py-0.5 font-mono text-[11px] text-nexora-text-muted">
                    {items.length}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5">
                  {items.map((task) => (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={() => setDraggedTask(task)}
                      onDragEnd={() => {
                        setDraggedTask(null);
                        setDragOverColumn(null);
                      }}
                      className="nexora-card-depth group cursor-grab rounded-xl p-3.5 transition-all hover:border-[#8B7CF6]/45 active:cursor-grabbing"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#8B7CF6]">
                          {task.code}
                        </span>
                        <div className="flex items-center gap-1">
                          <Badge tone={priorityToTone(task.priority)}>{task.priority}</Badge>
                          <GripVertical className="h-3.5 w-3.5 text-nexora-text-muted opacity-60" />
                        </div>
                      </div>

                      <p className="mt-2 text-sm font-medium text-nexora-text-primary leading-snug">
                        {task.title}
                      </p>

                      <div className="mt-3 flex items-center justify-between border-t border-nexora-border/60 pt-2.5">
                        <div className="flex items-center gap-1.5">
                          {task.assignee && (
                            <Avatar
                              firstName={task.assignee.firstName}
                              lastName={task.assignee.lastName}
                              size="sm"
                            />
                          )}
                          <span className="text-[11px] text-nexora-text-muted">
                            {formatDate(task.dueDate)}
                          </span>
                        </div>

                        {col.status !== 'COMPLETED' && (
                          <button
                            type="button"
                            title="Advance to next stage"
                            onClick={() => {
                              const currentIndex = COLUMNS.findIndex((c) => c.status === col.status);
                              const nextCol = COLUMNS[currentIndex + 1];
                              if (nextCol) {
                                moveMutation.mutate({
                                  taskId: task.id,
                                  status: nextCol.status,
                                  position: board[nextCol.status]?.length ?? 0,
                                });
                              }
                            }}
                            className="rounded-md p-1 text-nexora-text-muted hover:bg-nexora-elevated hover:text-[#8B7CF6]"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

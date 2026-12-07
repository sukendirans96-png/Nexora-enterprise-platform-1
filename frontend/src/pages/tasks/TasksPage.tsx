import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckSquare,
  Plus,
  Search,
  Sparkles,
  Paperclip,
  MessageSquare,
  ListChecks,
  Link2,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useDebounce, usePermissions } from '../../hooks';
import { aiService, organizationService, projectService, taskService } from '../../services';
import type { Priority, TaskStatus } from '../../types';
import { extractApiError, formatBytes, formatDate, formatRelativeTime } from '../../utils';
import { Avatar } from '../../components/common/Avatar';
import { Badge, priorityToTone, statusToTone } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select, Textarea } from '../../components/common/FormFields';
import { Modal } from '../../components/common/Modal';
import { EmptyState, LoadingSkeleton, Pagination } from '../../components/common/StateViews';

export const TasksPage: React.FC = () => {
  const { activeOrganization } = useAuth();
  const { canLeadTeam } = usePermissions();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newComment, setNewComment] = useState('');
  const [depTaskId, setDepTaskId] = useState('');

  const [form, setForm] = useState({
    projectId: '',
    title: '',
    description: '',
    status: 'TODO' as TaskStatus,
    priority: 'MEDIUM' as Priority,
    assigneeId: '',
    dueDate: '',
    estimatedHours: '',
  });

  const { data: tasksRes, isLoading } = useQuery({
    queryKey: [
      'tasks',
      activeOrganization?.id,
      debouncedSearch,
      statusFilter,
      priorityFilter,
      projectFilter,
      sortBy,
      page,
    ],
    queryFn: () =>
      taskService.list({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        projectId: projectFilter || undefined,
        sortBy,
        sortOrder: 'desc',
        page,
        limit: 10,
      }),
    enabled: Boolean(activeOrganization?.id),
  });

  const { data: projectsRes } = useQuery({
    queryKey: ['projects', 'dropdown', activeOrganization?.id],
    queryFn: () => projectService.list({ limit: 50 }),
    enabled: Boolean(activeOrganization?.id),
  });

  const { data: members } = useQuery({
    queryKey: ['org-members', activeOrganization?.id],
    queryFn: () => organizationService.listMembers(),
    enabled: Boolean(activeOrganization?.id),
  });

  const { data: selectedTask, isLoading: detailLoading } = useQuery({
    queryKey: ['task', selectedTaskId],
    queryFn: () => taskService.getById(selectedTaskId!),
    enabled: Boolean(selectedTaskId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      taskService.create({
        projectId: form.projectId,
        title: form.title,
        description: form.description || undefined,
        status: form.status,
        priority: form.priority,
        assigneeId: form.assigneeId || null,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
        estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : null,
      }),
    onSuccess: () => {
      showToast('Task created', 'success');
      setCreateOpen(false);
      setForm({
        projectId: '',
        title: '',
        description: '',
        status: 'TODO',
        priority: 'MEDIUM',
        assigneeId: '',
        dueDate: '',
        estimatedHours: '',
      });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['kanban'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const aiDescMutation = useMutation({
    mutationFn: () =>
      aiService.taskDescription({
        title: form.title,
        projectId: form.projectId || undefined,
      }),
    onSuccess: (res) => {
      setForm((prev) => ({ ...prev, description: res.content }));
      showToast('AI task specification generated', 'info');
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      taskService.update(id, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['task', selectedTaskId] });
      void queryClient.invalidateQueries({ queryKey: ['kanban'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: string) => taskService.remove(id),
    onSuccess: () => {
      showToast('Task deleted', 'success');
      setSelectedTaskId(null);
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['kanban'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const addSubtaskMutation = useMutation({
    mutationFn: () => taskService.addSubtask(selectedTaskId!, newSubtaskTitle),
    onSuccess: () => {
      setNewSubtaskTitle('');
      void queryClient.invalidateQueries({ queryKey: ['task', selectedTaskId] });
    },
  });

  const toggleSubtaskMutation = useMutation({
    mutationFn: ({ subtaskId, isCompleted }: { subtaskId: string; isCompleted: boolean }) =>
      taskService.toggleSubtask(selectedTaskId!, subtaskId, isCompleted),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['task', selectedTaskId] }),
  });

  const addCommentMutation = useMutation({
    mutationFn: () => taskService.addComment(selectedTaskId!, newComment),
    onSuccess: () => {
      setNewComment('');
      void queryClient.invalidateQueries({ queryKey: ['task', selectedTaskId] });
    },
  });

  const addDependencyMutation = useMutation({
    mutationFn: () => taskService.addDependency(selectedTaskId!, depTaskId),
    onSuccess: () => {
      setDepTaskId('');
      showToast('Dependency linked', 'success');
      void queryClient.invalidateQueries({ queryKey: ['task', selectedTaskId] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const uploadAttachmentMutation = useMutation({
    mutationFn: (file: File) => taskService.uploadAttachment(selectedTaskId!, file),
    onSuccess: () => {
      showToast('Attachment uploaded', 'success');
      void queryClient.invalidateQueries({ queryKey: ['task', selectedTaskId] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const tasks = tasksRes?.data ?? [];
  const meta = tasksRes?.meta;
  const projects = projectsRes?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-nexora-text-primary">Tasks</h1>
          <p className="text-sm text-nexora-text-muted">
            Track execution items, dependencies, subtasks, attachments, and discussions.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
          New Task
        </Button>
      </div>

      {/* Filters & Sorting */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-nexora-text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by code, title, or description..."
              className="h-10 w-full rounded-xl border border-nexora-border bg-nexora-elevated pl-10 pr-3 text-sm text-nexora-text-primary placeholder:text-nexora-text-muted focus:border-[#8B7CF6] focus:outline-none"
            />
          </div>
          <Select
            value={projectFilter}
            onChange={(e) => {
              setProjectFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { label: 'All Projects', value: '' },
              ...projects.map((p) => ({ label: `${p.key} · ${p.name}`, value: p.id })),
            ]}
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { label: 'All Statuses', value: '' },
              { label: 'Backlog', value: 'BACKLOG' },
              { label: 'To Do', value: 'TODO' },
              { label: 'In Progress', value: 'IN_PROGRESS' },
              { label: 'In Review', value: 'IN_REVIEW' },
              { label: 'Completed', value: 'COMPLETED' },
            ]}
          />
          <div className="flex gap-2">
            <Select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { label: 'Priority: All', value: '' },
                { label: 'Critical', value: 'CRITICAL' },
                { label: 'High', value: 'HIGH' },
                { label: 'Medium', value: 'MEDIUM' },
                { label: 'Low', value: 'LOW' },
              ]}
            />
            <Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              options={[
                { label: 'Newest', value: 'createdAt' },
                { label: 'Due Date', value: 'dueDate' },
                { label: 'Priority', value: 'priority' },
              ]}
            />
          </div>
        </div>
      </Card>

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-7 w-7" />}
          title="No tasks match your filters"
          description="Create a task or clear active filters to inspect workspace deliverables."
          action={<Button onClick={() => setCreateOpen(true)}>Create Task</Button>}
        />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-nexora-border bg-nexora-elevated/60 text-xs text-nexora-text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Task</th>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Assignee</th>
                  <th className="px-4 py-3 font-medium">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nexora-border/70">
                {tasks.map((task) => (
                  <tr
                    key={task.id}
                    onClick={() => setSelectedTaskId(task.id)}
                    className="cursor-pointer transition-colors hover:bg-nexora-elevated/50"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[#8B7CF6]">{task.code}</span>
                        <span className="font-medium text-nexora-text-primary">{task.title}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-[11px] text-nexora-text-muted">
                        <span className="inline-flex items-center gap-1">
                          <ListChecks className="h-3 w-3" /> {task._count?.subtasks ?? 0}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" /> {task._count?.comments ?? 0}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Paperclip className="h-3 w-3" /> {task._count?.attachments ?? 0}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-nexora-text-secondary">
                      {task.project?.name}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusToTone(task.status)}>{task.status}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={priorityToTone(task.priority)}>{task.priority}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      {task.assignee ? (
                        <div className="flex items-center gap-2">
                          <Avatar
                            firstName={task.assignee.firstName}
                            lastName={task.assignee.lastName}
                            size="sm"
                          />
                          <span className="text-xs text-nexora-text-primary">
                            {task.assignee.firstName} {task.assignee.lastName}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-nexora-text-muted">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-nexora-text-muted">
                      {formatDate(task.dueDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {meta && (
            <div className="border-t border-nexora-border px-4 pb-4">
              <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
            </div>
          )}
        </Card>
      )}

      {/* Create Task Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Task"
        subtitle="Assign ownership, priority, and due date."
        size="lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <Select
            label="Project"
            required
            value={form.projectId}
            onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            options={[
              { label: 'Select project...', value: '' },
              ...projects.map((p) => ({ label: `[${p.key}] ${p.name}`, value: p.id })),
            ]}
          />
          <Input
            label="Task Title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Implement zero-downtime migration script"
          />
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-nexora-text-secondary">Description</span>
              <button
                type="button"
                disabled={!form.title.trim() || aiDescMutation.isPending}
                onClick={() => aiDescMutation.mutate()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#8B7CF6] hover:underline disabled:opacity-40"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {aiDescMutation.isPending ? 'Drafting...' : 'Draft with AI'}
              </button>
            </div>
            <Textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Technical scope and acceptance criteria..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
              options={[
                { label: 'Backlog', value: 'BACKLOG' },
                { label: 'To Do', value: 'TODO' },
                { label: 'In Progress', value: 'IN_PROGRESS' },
                { label: 'In Review', value: 'IN_REVIEW' },
              ]}
            />
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
              options={[
                { label: 'Low', value: 'LOW' },
                { label: 'Medium', value: 'MEDIUM' },
                { label: 'High', value: 'HIGH' },
                { label: 'Critical', value: 'CRITICAL' },
              ]}
            />
            <Select
              label="Assignee"
              value={form.assigneeId}
              onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
              options={[
                { label: 'Unassigned', value: '' },
                ...(members ?? []).map((m) => ({
                  label: `${m.user.firstName} ${m.user.lastName}`,
                  value: m.userId,
                })),
              ]}
            />
            <Input
              label="Due Date"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!form.projectId} isLoading={createMutation.isPending}>
              Create Task
            </Button>
          </div>
        </form>
      </Modal>

      {/* Task Detail Modal */}
      <Modal
        isOpen={Boolean(selectedTaskId)}
        onClose={() => setSelectedTaskId(null)}
        title={selectedTask ? `${selectedTask.code} · ${selectedTask.title}` : 'Task Details'}
        size="xl"
      >
        {detailLoading || !selectedTask ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Badge tone={priorityToTone(selectedTask.priority)}>{selectedTask.priority}</Badge>
                <Select
                  value={selectedTask.status}
                  onChange={(e) =>
                    updateStatusMutation.mutate({
                      id: selectedTask.id,
                      status: e.target.value as TaskStatus,
                    })
                  }
                  className="w-40"
                  options={[
                    { label: 'Backlog', value: 'BACKLOG' },
                    { label: 'To Do', value: 'TODO' },
                    { label: 'In Progress', value: 'IN_PROGRESS' },
                    { label: 'In Review', value: 'IN_REVIEW' },
                    { label: 'Completed', value: 'COMPLETED' },
                  ]}
                />
              </div>
              {canLeadTeam && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => deleteTaskMutation.mutate(selectedTask.id)}
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                >
                  Delete Task
                </Button>
              )}
            </div>

            <p className="whitespace-pre-wrap rounded-xl border border-nexora-border bg-nexora-elevated/40 p-4 text-sm text-nexora-text-primary">
              {selectedTask.description || 'No description provided.'}
            </p>

            {/* Subtasks */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-nexora-text-primary flex items-center gap-1.5">
                <ListChecks className="h-4 w-4 text-[#8B7CF6]" /> Subtasks
              </h3>
              <div className="space-y-1.5">
                {selectedTask.subtasks?.map((st) => (
                  <label
                    key={st.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-nexora-border px-3 py-2 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={st.isCompleted}
                      onChange={(e) =>
                        toggleSubtaskMutation.mutate({
                          subtaskId: st.id,
                          isCompleted: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#5046E5]"
                    />
                    <span className={st.isCompleted ? 'line-through text-nexora-text-muted' : ''}>
                      {st.title}
                    </span>
                  </label>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newSubtaskTitle.trim()) addSubtaskMutation.mutate();
                }}
                className="flex gap-2"
              >
                <Input
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder="Add a subtask..."
                  className="h-9"
                />
                <Button type="submit" size="sm" variant="secondary">
                  Add
                </Button>
              </form>
            </div>

            {/* Dependencies */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-nexora-text-primary flex items-center gap-1.5">
                <Link2 className="h-4 w-4 text-[#2078CF]" /> Dependencies (Blocked By)
              </h3>
              <div className="flex flex-wrap gap-2">
                {selectedTask.blockedBy?.map((dep) => (
                  <Badge key={dep.id} tone={statusToTone(dep.dependsOn.status)}>
                    {dep.dependsOn.code}: {dep.dependsOn.title}
                  </Badge>
                ))}
              </div>
              {canLeadTeam && (
                <div className="flex gap-2">
                  <Select
                    value={depTaskId}
                    onChange={(e) => setDepTaskId(e.target.value)}
                    options={[
                      { label: 'Link blocking task...', value: '' },
                      ...tasks
                        .filter((t) => t.id !== selectedTask.id)
                        .map((t) => ({ label: `${t.code} · ${t.title}`, value: t.id })),
                    ]}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!depTaskId}
                    onClick={() => addDependencyMutation.mutate()}
                  >
                    Link
                  </Button>
                </div>
              )}
            </div>

            {/* Attachments */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-nexora-text-primary flex items-center gap-1.5">
                  <Paperclip className="h-4 w-4 text-[#8B7CF6]" /> Attachments
                </h3>
                <label className="cursor-pointer rounded-lg border border-nexora-border bg-nexora-elevated px-3 py-1.5 text-xs font-medium hover:border-[#8B7CF6]/40">
                  Upload File
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadAttachmentMutation.mutate(file);
                    }}
                  />
                </label>
              </div>
              <div className="space-y-1.5">
                {selectedTask.attachments?.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between rounded-lg border border-nexora-border px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium">{att.originalName}</span>
                    <span className="text-nexora-text-muted">{formatBytes(att.sizeBytes)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Comments */}
            <div className="space-y-3 border-t border-nexora-border pt-4">
              <h3 className="text-sm font-semibold text-nexora-text-primary flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4 text-[#8B7CF6]" /> Comments
              </h3>
              <div className="space-y-2.5 max-h-48 overflow-y-auto">
                {selectedTask.comments?.map((c) => (
                  <div key={c.id} className="rounded-xl border border-nexora-border bg-nexora-elevated/50 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-nexora-text-primary">
                        {c.author.firstName} {c.author.lastName}
                      </span>
                      <span className="text-nexora-text-muted">{formatRelativeTime(c.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-xs text-nexora-text-secondary">{c.content}</p>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newComment.trim()) addCommentMutation.mutate();
                }}
                className="flex gap-2"
              >
                <Input
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Write a comment (use @username to mention)..."
                />
                <Button type="submit" isLoading={addCommentMutation.isPending}>
                  Post
                </Button>
              </form>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

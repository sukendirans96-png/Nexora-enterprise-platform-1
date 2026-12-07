import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderKanban, Plus, Search, Calendar, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useDebounce, usePermissions } from '../../hooks';
import { organizationService, projectService } from '../../services';
import type { Priority, ProjectStatus } from '../../types';
import { extractApiError, formatDate } from '../../utils';
import { Badge, priorityToTone, statusToTone } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select, Textarea } from '../../components/common/FormFields';
import { Modal } from '../../components/common/Modal';
import { EmptyState, LoadingSkeleton, Pagination } from '../../components/common/StateViews';
import { Avatar } from '../../components/common/Avatar';

export const ProjectsPage: React.FC = () => {
  const { activeOrganization } = useAuth();
  const { canManageProjects } = usePermissions();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    key: '',
    description: '',
    status: 'ACTIVE' as ProjectStatus,
    priority: 'HIGH' as Priority,
    managerId: '',
    deadline: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['projects', activeOrganization?.id, debouncedSearch, statusFilter, page],
    queryFn: () =>
      projectService.list({
        search: debouncedSearch || undefined,
        status: (statusFilter as ProjectStatus) || undefined,
        page,
        limit: 9,
      }),
    enabled: Boolean(activeOrganization?.id),
  });

  const { data: members } = useQuery({
    queryKey: ['org-members', activeOrganization?.id],
    queryFn: () => organizationService.listMembers(),
    enabled: Boolean(activeOrganization?.id) && createOpen,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      projectService.create({
        name: form.name,
        key: form.key.toUpperCase(),
        description: form.description || undefined,
        status: form.status,
        priority: form.priority,
        managerId: form.managerId || null,
        deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
      }),
    onSuccess: () => {
      showToast('Project created successfully', 'success');
      setCreateOpen(false);
      setForm({ name: '', key: '', description: '', status: 'ACTIVE', priority: 'HIGH', managerId: '', deadline: '' });
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const projects = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-nexora-text-primary">Projects</h1>
          <p className="text-sm text-nexora-text-muted">
            Manage enterprise initiatives, milestones, and cross-functional teams.
          </p>
        </div>
        {canManageProjects && (
          <Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
            New Project
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-nexora-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search projects by name, key, or description..."
            className="h-10 w-full rounded-xl border border-nexora-border bg-nexora-surface pl-10 pr-4 text-sm text-nexora-text-primary placeholder:text-nexora-text-muted focus:border-[#8B7CF6] focus:outline-none"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="sm:w-48"
          options={[
            { label: 'All Statuses', value: '' },
            { label: 'Planning', value: 'PLANNING' },
            { label: 'Active', value: 'ACTIVE' },
            { label: 'On Hold', value: 'ON_HOLD' },
            { label: 'Completed', value: 'COMPLETED' },
          ]}
        />
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-7 w-7" />}
          title="No projects found"
          description="Create a new project or adjust your search filters to view initiatives."
          action={
            canManageProjects ? (
              <Button onClick={() => setCreateOpen(true)}>Create First Project</Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <Link key={project.id} to={`/projects/${project.id}`}>
                <Card hover className="flex h-full flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#5046E5]/15 px-2.5 py-1 font-mono text-xs font-semibold text-[#C7C1FF]">
                        {project.key}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={priorityToTone(project.priority)}>{project.priority}</Badge>
                        <Badge tone={statusToTone(project.status)}>{project.status}</Badge>
                      </div>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-nexora-text-primary">
                      {project.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs text-nexora-text-muted">
                      {project.description || 'No project brief provided.'}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3 border-t border-nexora-border pt-4">
                    <div>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-nexora-text-muted">Completion</span>
                        <span className="font-semibold text-nexora-text-primary">
                          {project.progress}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-nexora-elevated">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#5046E5] to-[#2078CF]"
                          style={{ width: `${project.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-nexora-text-muted">
                      <div className="flex items-center gap-2">
                        {project.manager && (
                          <Avatar
                            firstName={project.manager.firstName}
                            lastName={project.manager.lastName}
                            size="sm"
                          />
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" /> {project._count?.members ?? 0}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" /> {formatDate(project.deadline)}
                      </span>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          {meta && (
            <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
          )}
        </>
      )}

      {/* Create Project Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Initialize Enterprise Project"
        subtitle="Configure project governance, manager ownership, and target deadline."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Input
                label="Project Name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Cloud Observability v4"
              />
            </div>
            <Input
              label="Key"
              required
              maxLength={10}
              value={form.key}
              onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase() })}
              placeholder="OBS"
            />
          </div>

          <Textarea
            label="Description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Scope, key deliverables, and architectural goals..."
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
              options={[
                { label: 'Planning', value: 'PLANNING' },
                { label: 'Active', value: 'ACTIVE' },
                { label: 'On Hold', value: 'ON_HOLD' },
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
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Project Manager"
              value={form.managerId}
              onChange={(e) => setForm({ ...form, managerId: e.target.value })}
              options={[
                { label: 'Assign to Me', value: '' },
                ...(members ?? []).map((m) => ({
                  label: `${m.user.firstName} ${m.user.lastName}`,
                  value: m.userId,
                })),
              ]}
            />
            <Input
              label="Target Deadline"
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              Create Project
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

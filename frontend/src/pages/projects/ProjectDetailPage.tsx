import React, { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Flag, Plus, Sparkles, Trash2, UserPlus } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { usePermissions } from '../../hooks';
import { aiService, organizationService, projectService } from '../../services';
import type { MilestoneStatus, ProjectStatus, Role } from '../../types';
import { extractApiError, formatDate } from '../../utils';
import { Avatar } from '../../components/common/Avatar';
import { Badge, priorityToTone, statusToTone } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select } from '../../components/common/FormFields';
import { Modal } from '../../components/common/Modal';
import { LoadingSkeleton } from '../../components/common/StateViews';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { canManageProjects, canManageOrg } = usePermissions();

  const [milestoneModal, setMilestoneModal] = useState(false);
  const [memberModal, setMemberModal] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [msForm, setMsForm] = useState({ title: '', description: '', dueDate: '' });
  const [memberForm, setMemberForm] = useState({ userId: '', role: 'EMPLOYEE' as Role });

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => projectService.getById(id!),
    enabled: Boolean(id),
  });

  const { data: orgMembers } = useQuery({
    queryKey: ['org-members'],
    queryFn: () => organizationService.listMembers(),
    enabled: memberModal,
  });

  const statusMutation = useMutation({
    mutationFn: (status: ProjectStatus) => projectService.update(id!, { status }),
    onSuccess: () => {
      showToast('Project status updated', 'success');
      void queryClient.invalidateQueries({ queryKey: ['project', id] });
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => projectService.remove(id!),
    onSuccess: () => {
      showToast('Project deleted', 'success');
      navigate('/projects');
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const milestoneMutation = useMutation({
    mutationFn: () =>
      projectService.createMilestone(id!, {
        title: msForm.title,
        description: msForm.description || undefined,
        dueDate: new Date(msForm.dueDate).toISOString(),
      }),
    onSuccess: () => {
      showToast('Milestone added', 'success');
      setMilestoneModal(false);
      setMsForm({ title: '', description: '', dueDate: '' });
      void queryClient.invalidateQueries({ queryKey: ['project', id] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const toggleMilestoneMutation = useMutation({
    mutationFn: ({ msId, status }: { msId: string; status: MilestoneStatus }) =>
      projectService.updateMilestone(id!, msId, { status }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const addMemberMutation = useMutation({
    mutationFn: () => projectService.addMember(id!, memberForm.userId, memberForm.role),
    onSuccess: () => {
      showToast('Member added to project', 'success');
      setMemberModal(false);
      void queryClient.invalidateQueries({ queryKey: ['project', id] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const aiSummaryMutation = useMutation({
    mutationFn: () => aiService.projectSummary(id!),
    onSuccess: (res) => setAiSummary(res.content),
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  if (isLoading || !project) return <LoadingSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-xs text-nexora-text-muted hover:text-nexora-text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Projects
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg bg-[#5046E5]/20 px-2.5 py-1 font-mono text-xs font-semibold text-[#C7C1FF]">
              {project.key}
            </span>
            <h1 className="text-2xl font-bold text-nexora-text-primary">{project.name}</h1>
            <Badge tone={priorityToTone(project.priority)}>{project.priority}</Badge>
            <Badge tone={statusToTone(project.status)}>{project.status}</Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            isLoading={aiSummaryMutation.isPending}
            onClick={() => aiSummaryMutation.mutate()}
            leftIcon={<Sparkles className="h-4 w-4 text-[#8B7CF6]" />}
          >
            AI Executive Summary
          </Button>
          {canManageProjects && (
            <Select
              value={project.status}
              onChange={(e) => statusMutation.mutate(e.target.value as ProjectStatus)}
              className="w-40"
              options={[
                { label: 'Planning', value: 'PLANNING' },
                { label: 'Active', value: 'ACTIVE' },
                { label: 'On Hold', value: 'ON_HOLD' },
                { label: 'Completed', value: 'COMPLETED' },
              ]}
            />
          )}
          {canManageOrg && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => deleteMutation.mutate()}
              leftIcon={<Trash2 className="h-4 w-4" />}
            >
              Delete
            </Button>
          )}
        </div>
      </div>

      {aiSummary && (
        <Card className="border-[#8B7CF6]/40 bg-gradient-to-br from-[#1E1B4B]/40 to-nexora-surface">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#C7C1FF] flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#8B7CF6]" /> AI Project Intelligence Brief
            </h2>
            <button
              type="button"
              onClick={() => setAiSummary(null)}
              className="text-xs text-nexora-text-muted hover:text-nexora-text-primary"
            >
              Dismiss
            </button>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-nexora-text-primary">
            {aiSummary}
          </pre>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 space-y-4">
          <h2 className="text-base font-semibold text-nexora-text-primary">Project Brief & Progress</h2>
          <p className="text-sm text-nexora-text-muted">
            {project.description || 'No description provided.'}
          </p>
          <div className="grid grid-cols-3 gap-4 rounded-xl border border-nexora-border bg-nexora-elevated/60 p-4 text-xs">
            <div>
              <p className="text-nexora-text-muted">Progress</p>
              <p className="mt-1 text-lg font-bold text-nexora-text-primary">{project.progress}%</p>
            </div>
            <div>
              <p className="text-nexora-text-muted">Tracked Tasks</p>
              <p className="mt-1 text-lg font-bold text-nexora-text-primary">
                {project._count?.tasks ?? 0}
              </p>
            </div>
            <div>
              <p className="text-nexora-text-muted">Deadline</p>
              <p className="mt-1 text-sm font-semibold text-nexora-text-primary">
                {formatDate(project.deadline)}
              </p>
            </div>
          </div>

          {/* Milestones */}
          <div className="pt-2">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-nexora-text-primary flex items-center gap-1.5">
                <Flag className="h-4 w-4 text-[#8B7CF6]" /> Milestones
              </h3>
              {canManageProjects && (
                <Button size="sm" variant="secondary" onClick={() => setMilestoneModal(true)} leftIcon={<Plus className="h-3.5 w-3.5" />}>
                  Add Milestone
                </Button>
              )}
            </div>
            {(project.milestones?.length ?? 0) === 0 ? (
              <p className="text-xs text-nexora-text-muted">No milestones scheduled yet.</p>
            ) : (
              <div className="space-y-2.5">
                {project.milestones?.map((ms) => (
                  <div
                    key={ms.id}
                    className="flex items-center justify-between rounded-xl border border-nexora-border bg-nexora-elevated/50 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-nexora-text-primary">{ms.title}</p>
                      <p className="text-xs text-nexora-text-muted">Due {formatDate(ms.dueDate)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={statusToTone(ms.status)}>{ms.status}</Badge>
                      {canManageProjects && ms.status !== 'COMPLETED' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            toggleMilestoneMutation.mutate({ msId: ms.id, status: 'COMPLETED' })
                          }
                        >
                          Mark Done
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Project Members */}
        <Card className="lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-nexora-text-primary">Project Members</h2>
            {canManageProjects && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setMemberModal(true)}
                leftIcon={<UserPlus className="h-3.5 w-3.5" />}
              >
                Add Member
              </Button>
            )}
          </div>
          <div className="space-y-3">
            {project.members?.map((m) => (
              <div key={m.id} className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Avatar
                    firstName={m.user.firstName}
                    lastName={m.user.lastName}
                    avatarUrl={m.user.avatarUrl}
                    size="sm"
                  />
                  <div>
                    <p className="text-sm font-medium text-nexora-text-primary">
                      {m.user.firstName} {m.user.lastName}
                    </p>
                    <p className="text-xs text-nexora-text-muted">{m.user.jobTitle || m.user.email}</p>
                  </div>
                </div>
                <Badge tone="violet">{m.role}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Add Milestone Modal */}
      <Modal isOpen={milestoneModal} onClose={() => setMilestoneModal(false)} title="Add Milestone">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            milestoneMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Title"
            required
            value={msForm.title}
            onChange={(e) => setMsForm({ ...msForm, title: e.target.value })}
          />
          <Input
            label="Description"
            value={msForm.description}
            onChange={(e) => setMsForm({ ...msForm, description: e.target.value })}
          />
          <Input
            label="Due Date"
            type="date"
            required
            value={msForm.dueDate}
            onChange={(e) => setMsForm({ ...msForm, dueDate: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setMilestoneModal(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={milestoneMutation.isPending}>
              Save Milestone
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Member Modal */}
      <Modal isOpen={memberModal} onClose={() => setMemberModal(false)} title="Assign Project Member">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMemberMutation.mutate();
          }}
          className="space-y-4"
        >
          <Select
            label="Organization Member"
            value={memberForm.userId}
            onChange={(e) => setMemberForm({ ...memberForm, userId: e.target.value })}
            options={[
              { label: 'Select member...', value: '' },
              ...(orgMembers ?? []).map((m) => ({
                label: `${m.user.firstName} ${m.user.lastName} (${m.user.email})`,
                value: m.userId,
              })),
            ]}
          />
          <Select
            label="Project Role"
            value={memberForm.role}
            onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value as Role })}
            options={[
              { label: 'Employee', value: 'EMPLOYEE' },
              { label: 'Team Leader', value: 'TEAM_LEADER' },
              { label: 'Project Manager', value: 'PROJECT_MANAGER' },
            ]}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setMemberModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!memberForm.userId} isLoading={addMemberMutation.isPending}>
              Assign Member
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

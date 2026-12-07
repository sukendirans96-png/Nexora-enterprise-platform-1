import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Plus, Sparkles, Users, Activity } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { usePermissions } from '../../hooks';
import { aiService, collaborationService, organizationService } from '../../services';
import { extractApiError, formatRelativeTime } from '../../utils';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select, Textarea } from '../../components/common/FormFields';
import { Modal } from '../../components/common/Modal';
import { LoadingSkeleton } from '../../components/common/StateViews';

export const TeamsPage: React.FC = () => {
  const { activeOrganization } = useAuth();
  const { canLeadTeam } = usePermissions();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [teamModal, setTeamModal] = useState(false);
  const [discussionModal, setDiscussionModal] = useState(false);
  const [teamForm, setTeamForm] = useState({ name: '', description: '' });
  const [discForm, setDiscForm] = useState({ title: '', content: '', teamId: '' });
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [summaryMap, setSummaryMap] = useState<Record<string, string>>({});
  const [addMemberTeamId, setAddMemberTeamId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState('');

  const { data: teams, isLoading: teamsLoading } = useQuery({
    queryKey: ['teams', activeOrganization?.id],
    queryFn: () => collaborationService.listTeams(),
    enabled: Boolean(activeOrganization?.id),
  });

  const { data: discussions } = useQuery({
    queryKey: ['discussions', activeOrganization?.id],
    queryFn: () => collaborationService.listDiscussions(),
    enabled: Boolean(activeOrganization?.id),
  });

  const { data: activity } = useQuery({
    queryKey: ['activity', activeOrganization?.id],
    queryFn: () => collaborationService.listActivity(20),
    enabled: Boolean(activeOrganization?.id),
  });

  const { data: orgMembers } = useQuery({
    queryKey: ['org-members', activeOrganization?.id],
    queryFn: () => organizationService.listMembers(),
    enabled: Boolean(addMemberTeamId),
  });

  const createTeamMutation = useMutation({
    mutationFn: () => collaborationService.createTeam(teamForm),
    onSuccess: () => {
      showToast('Team created', 'success');
      setTeamModal(false);
      setTeamForm({ name: '', description: '' });
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const addTeamMemberMutation = useMutation({
    mutationFn: () => collaborationService.addTeamMember(addMemberTeamId!, selectedUserId, false),
    onSuccess: () => {
      showToast('Member added to team', 'success');
      setAddMemberTeamId(null);
      setSelectedUserId('');
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const createDiscMutation = useMutation({
    mutationFn: () =>
      collaborationService.createDiscussion({
        title: discForm.title,
        content: discForm.content,
        teamId: discForm.teamId || null,
      }),
    onSuccess: () => {
      showToast('Discussion published', 'success');
      setDiscussionModal(false);
      setDiscForm({ title: '', content: '', teamId: '' });
      void queryClient.invalidateQueries({ queryKey: ['discussions'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const replyMutation = useMutation({
    mutationFn: ({ id, content }: { id: string; content: string }) =>
      collaborationService.replyDiscussion(id, content),
    onSuccess: (_res, vars) => {
      setReplyText((prev) => ({ ...prev, [vars.id]: '' }));
      void queryClient.invalidateQueries({ queryKey: ['discussions'] });
    },
  });

  const summarizeMutation = useMutation({
    mutationFn: (discussionId: string) => aiService.discussionSummary(discussionId),
    onSuccess: (res, discussionId) => {
      setSummaryMap((prev) => ({ ...prev, [discussionId]: res.content }));
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  if (teamsLoading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-nexora-text-primary">Teams & Collaboration</h1>
          <p className="text-sm text-nexora-text-muted">
            Coordinate engineering squads, threaded discussions with @mentions, and activity feeds.
          </p>
        </div>
        <div className="flex gap-2">
          {canLeadTeam && (
            <Button variant="secondary" onClick={() => setTeamModal(true)} leftIcon={<Plus className="h-4 w-4" />}>
              New Team
            </Button>
          )}
          <Button onClick={() => setDiscussionModal(true)} leftIcon={<MessageSquare className="h-4 w-4" />}>
            Start Discussion
          </Button>
        </div>
      </div>

      {/* Teams Grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {(teams ?? []).map((team) => (
          <Card key={team.id}>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-semibold text-nexora-text-primary flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#8B7CF6]" /> {team.name}
                </h2>
                <p className="mt-1 text-xs text-nexora-text-muted">
                  {team.description || 'Cross-functional delivery squad'}
                </p>
              </div>
              {canLeadTeam && (
                <Button size="sm" variant="secondary" onClick={() => setAddMemberTeamId(team.id)}>
                  Add Member
                </Button>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {team.members.map((m) => (
                <div
                  key={m.id}
                  className="inline-flex items-center gap-2 rounded-full border border-nexora-border bg-nexora-elevated px-2.5 py-1 text-xs"
                >
                  <Avatar firstName={m.user.firstName} lastName={m.user.lastName} size="sm" />
                  <span>
                    {m.user.firstName} {m.user.lastName}
                  </span>
                  {m.isLead && <Badge tone="violet">Lead</Badge>}
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {/* Discussions + Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <h2 className="text-base font-semibold text-nexora-text-primary">Discussions</h2>
          {(discussions ?? []).map((disc) => (
            <Card key={disc.id} className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-nexora-text-primary">{disc.title}</h3>
                    {disc.isPinned && <Badge tone="violet">Pinned</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-nexora-text-muted">
                    Started by {disc.author.firstName} {disc.author.lastName} ·{' '}
                    {formatRelativeTime(disc.createdAt)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => summarizeMutation.mutate(disc.id)}
                  leftIcon={<Sparkles className="h-3.5 w-3.5 text-[#8B7CF6]" />}
                >
                  AI Digest
                </Button>
              </div>

              <p className="text-sm text-nexora-text-secondary leading-relaxed">{disc.content}</p>

              {summaryMap[disc.id] && (
                <div className="rounded-xl border border-[#8B7CF6]/35 bg-[#5046E5]/10 p-3 text-xs whitespace-pre-wrap">
                  {summaryMap[disc.id]}
                </div>
              )}

              <div className="space-y-2 border-t border-nexora-border pt-3">
                {disc.comments.map((c) => (
                  <div key={c.id} className="rounded-xl bg-nexora-elevated/60 px-3 py-2 text-xs">
                    <span className="font-semibold text-nexora-text-primary">
                      {c.author.firstName} {c.author.lastName}:{' '}
                    </span>
                    <span className="text-nexora-text-secondary">{c.content}</span>
                  </div>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = replyText[disc.id]?.trim();
                    if (text) replyMutation.mutate({ id: disc.id, content: text });
                  }}
                  className="flex gap-2 pt-1"
                >
                  <Input
                    value={replyText[disc.id] ?? ''}
                    onChange={(e) => setReplyText((prev) => ({ ...prev, [disc.id]: e.target.value }))}
                    placeholder="Reply to thread (use @handle to mention)..."
                    className="h-9"
                  />
                  <Button type="submit" size="sm">
                    Reply
                  </Button>
                </form>
              </div>
            </Card>
          ))}
        </div>

        <Card className="lg:col-span-4 h-fit">
          <h2 className="mb-4 text-base font-semibold text-nexora-text-primary flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#2078CF]" /> Activity History
          </h2>
          <div className="space-y-3">
            {(activity ?? []).map((item) => (
              <div key={item.id} className="border-b border-nexora-border/60 pb-2.5 last:border-0">
                <p className="text-xs text-nexora-text-primary">{item.summary}</p>
                <p className="mt-0.5 text-[11px] text-nexora-text-muted">
                  {formatRelativeTime(item.createdAt)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Create Team Modal */}
      <Modal isOpen={teamModal} onClose={() => setTeamModal(false)} title="Create Team">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createTeamMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Team Name"
            required
            value={teamForm.name}
            onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
          />
          <Textarea
            label="Description"
            rows={3}
            value={teamForm.description}
            onChange={(e) => setTeamForm({ ...teamForm, description: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setTeamModal(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createTeamMutation.isPending}>
              Create Team
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Team Member Modal */}
      <Modal isOpen={Boolean(addMemberTeamId)} onClose={() => setAddMemberTeamId(null)} title="Add Team Member">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addTeamMemberMutation.mutate();
          }}
          className="space-y-4"
        >
          <Select
            label="Member"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            options={[
              { label: 'Select member...', value: '' },
              ...(orgMembers ?? []).map((m) => ({
                label: `${m.user.firstName} ${m.user.lastName}`,
                value: m.userId,
              })),
            ]}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setAddMemberTeamId(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!selectedUserId}>
              Add to Team
            </Button>
          </div>
        </form>
      </Modal>

      {/* New Discussion Modal */}
      <Modal isOpen={discussionModal} onClose={() => setDiscussionModal(false)} title="Start Discussion">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createDiscMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Topic Title"
            required
            value={discForm.title}
            onChange={(e) => setDiscForm({ ...discForm, title: e.target.value })}
          />
          <Select
            label="Team (Optional)"
            value={discForm.teamId}
            onChange={(e) => setDiscForm({ ...discForm, teamId: e.target.value })}
            options={[
              { label: 'Organization-wide', value: '' },
              ...(teams ?? []).map((t) => ({ label: t.name, value: t.id })),
            ]}
          />
          <Textarea
            label="Message"
            rows={4}
            required
            value={discForm.content}
            onChange={(e) => setDiscForm({ ...discForm, content: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDiscussionModal(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createDiscMutation.isPending}>
              Publish
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

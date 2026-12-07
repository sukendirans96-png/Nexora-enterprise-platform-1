import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Sparkles, Bot, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { aiService, collaborationService, projectService } from '../../services';
import type { AiAnalysisResult } from '../../types';
import { extractApiError } from '../../utils';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select, Textarea } from '../../components/common/FormFields';

export const AiAssistantPage: React.FC = () => {
  const { activeOrganization } = useAuth();
  const { showToast } = useToast();

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedDiscussionId, setSelectedDiscussionId] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskContext, setTaskContext] = useState('');
  const [result, setResult] = useState<AiAnalysisResult | null>(null);

  const { data: status } = useQuery({
    queryKey: ['ai-status'],
    queryFn: () => aiService.getStatus(),
  });

  const { data: projectsRes } = useQuery({
    queryKey: ['projects', 'ai', activeOrganization?.id],
    queryFn: () => projectService.list({ limit: 50 }),
    enabled: Boolean(activeOrganization?.id),
  });

  const { data: discussions } = useQuery({
    queryKey: ['discussions', 'ai', activeOrganization?.id],
    queryFn: () => collaborationService.listDiscussions(),
    enabled: Boolean(activeOrganization?.id),
  });

  const projectSummaryMut = useMutation({
    mutationFn: () => aiService.projectSummary(selectedProjectId),
    onSuccess: (res) => setResult(res),
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const taskDescMut = useMutation({
    mutationFn: () =>
      aiService.taskDescription({
        title: taskTitle,
        projectId: selectedProjectId || undefined,
        context: taskContext || undefined,
      }),
    onSuccess: (res) => setResult(res),
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const priorityMut = useMutation({
    mutationFn: () =>
      aiService.suggestPriority({
        title: taskTitle,
        description: taskContext || undefined,
      }),
    onSuccess: (res) => setResult(res),
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const discussionMut = useMutation({
    mutationFn: () => aiService.discussionSummary(selectedDiscussionId),
    onSuccess: (res) => setResult(res),
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const delayMut = useMutation({
    mutationFn: () => aiService.delayInsights(selectedProjectId || undefined),
    onSuccess: (res) => setResult(res),
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const projects = projectsRes?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-nexora-text-primary flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-[#8B7CF6]" /> AI Productivity Assistant
          </h1>
          <p className="text-sm text-nexora-text-muted">
            Server-side Gemini intelligence for project briefs, specifications, priority triage, and delay risks.
          </p>
        </div>
        <Badge tone={status?.configured ? 'green' : 'amber'}>
          {status?.configured
            ? `Gemini Connected (${status.model})`
            : 'Heuristic Fallback Mode (Set GEMINI_API_KEY)'}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-nexora-text-primary">
              Project Summaries & Delay Insights
            </h2>
            <Select
              label="Target Project"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              options={[
                { label: 'Select a project (or all for delay scan)...', value: '' },
                ...projects.map((p) => ({ label: `[${p.key}] ${p.name}`, value: p.id })),
              ]}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={!selectedProjectId}
                isLoading={projectSummaryMut.isPending}
                onClick={() => projectSummaryMut.mutate()}
              >
                Generate Project Summary
              </Button>
              <Button
                variant="secondary"
                isLoading={delayMut.isPending}
                onClick={() => delayMut.mutate()}
              >
                Analyze Project Delays
              </Button>
            </div>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-nexora-text-primary">
              Task Specification & Priority Triage
            </h2>
            <Input
              label="Task Title"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g. Implement OAuth2 PKCE rotation for SSO"
            />
            <Textarea
              label="Additional Technical Context"
              rows={3}
              value={taskContext}
              onChange={(e) => setTaskContext(e.target.value)}
              placeholder="Optional constraints, SLA requirements, or dependencies..."
            />
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={taskTitle.trim().length < 3}
                isLoading={taskDescMut.isPending}
                onClick={() => taskDescMut.mutate()}
              >
                Generate Task Description
              </Button>
              <Button
                variant="secondary"
                disabled={taskTitle.trim().length < 3}
                isLoading={priorityMut.isPending}
                onClick={() => priorityMut.mutate()}
              >
                Suggest Priority
              </Button>
            </div>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-nexora-text-primary">
              Discussion Thread Digest
            </h2>
            <Select
              label="Discussion Thread"
              value={selectedDiscussionId}
              onChange={(e) => setSelectedDiscussionId(e.target.value)}
              options={[
                { label: 'Select a discussion...', value: '' },
                ...(discussions ?? []).map((d) => ({ label: d.title, value: d.id })),
              ]}
            />
            <Button
              disabled={!selectedDiscussionId}
              isLoading={discussionMut.isPending}
              onClick={() => discussionMut.mutate()}
            >
              Summarize Discussion
            </Button>
          </Card>
        </div>

        {/* Output Panel */}
        <Card className="lg:col-span-6 flex flex-col">
          <div className="mb-4 flex items-center justify-between border-b border-nexora-border pb-3">
            <h2 className="text-base font-semibold text-nexora-text-primary flex items-center gap-2">
              <Bot className="h-5 w-5 text-[#8B7CF6]" /> Intelligence Output
            </h2>
            {result && (
              <Badge tone={result.provider === 'gemini' ? 'green' : 'blue'}>
                {result.provider}
              </Badge>
            )}
          </div>

          {result?.notice && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3 text-xs text-[#FCD34D]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{result.notice}</span>
            </div>
          )}

          {result ? (
            <pre className="flex-1 whitespace-pre-wrap rounded-xl border border-nexora-border bg-nexora-elevated/50 p-4 font-sans text-sm leading-relaxed text-nexora-text-primary">
              {result.content}
            </pre>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center py-16 text-center text-sm text-nexora-text-muted">
              <Sparkles className="mb-3 h-8 w-8 text-[#8B7CF6]/70" />
              Select an operation on the left to generate real-time project intelligence.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

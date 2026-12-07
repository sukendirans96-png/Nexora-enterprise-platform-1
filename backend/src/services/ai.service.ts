import { TaskStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { AppError } from '../utils/AppError';

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: { message?: string };
}

export interface AiResult {
  provider: 'gemini' | 'heuristic-fallback';
  configured: boolean;
  model: string;
  content: string;
  notice?: string;
}

async function callGemini(prompt: string): Promise<{ text: string | null; notice?: string }> {
  if (!env.GEMINI_API_KEY || env.GEMINI_API_KEY.trim().length === 0) {
    return {
      text: null,
      notice:
        'GEMINI_API_KEY is not configured on the server. Returning structured workspace intelligence summary generated from live database metrics.',
    };
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      env.GEMINI_MODEL
    )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 900,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      logger.warn('Gemini API request failed', { status: response.status, errText });
      return {
        text: null,
        notice: `Gemini API returned HTTP ${response.status}. Returning deterministic database-backed insights.`,
      };
    }

    const data = (await response.json()) as GeminiResponse;
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
    if (!text) {
      return {
        text: null,
        notice: 'Gemini API returned an empty response. Returning deterministic insights.',
      };
    }

    return { text };
  } catch (error) {
    logger.warn('Gemini API connection error', {
      error: error instanceof Error ? error.message : String(error),
    });
    return {
      text: null,
      notice: 'Unable to reach Gemini API. Returning deterministic database-backed insights.',
    };
  }
}

export const aiService = {
  getStatus() {
    return {
      configured: Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0),
      model: env.GEMINI_MODEL,
    };
  },

  async summarizeProject(organizationId: string, projectId: string): Promise<AiResult> {
    const project = await prisma.project.findFirst({
      where: { id: projectId, organizationId },
      include: {
        tasks: {
          select: { code: true, title: true, status: true, priority: true, dueDate: true },
        },
        milestones: { select: { title: true, status: true, dueDate: true } },
      },
    });

    if (!project) {
      throw new AppError(404, 'NOT_FOUND', 'Project not found');
    }

    const now = new Date();
    const total = project.tasks.length;
    const completed = project.tasks.filter((t) => t.status === TaskStatus.COMPLETED).length;
    const overdue = project.tasks.filter(
      (t) => t.status !== TaskStatus.COMPLETED && t.dueDate && t.dueDate < now
    );

    const prompt = [
      `You are an enterprise engineering program director.`,
      `Summarize project "${project.name}" (${project.key}) concisely in markdown with sections: Executive Status, Key Risks, and Next Actions.`,
      `Project status: ${project.status}, Priority: ${project.priority}, Progress: ${project.progress}%.`,
      `Tasks: ${completed}/${total} completed, ${overdue.length} overdue.`,
      `Milestones: ${project.milestones.map((m) => `${m.title} (${m.status})`).join('; ') || 'None'}.`,
      `Top open tasks: ${project.tasks
        .filter((t) => t.status !== TaskStatus.COMPLETED)
        .slice(0, 8)
        .map((t) => `[${t.code}] ${t.title} (${t.priority}, ${t.status})`)
        .join('; ')}`,
    ].join('\n');

    const gemini = await callGemini(prompt);
    if (gemini.text) {
      return {
        provider: 'gemini',
        configured: true,
        model: env.GEMINI_MODEL,
        content: gemini.text,
      };
    }

    const fallback = [
      `### Executive Summary: ${project.name} (${project.key})`,
      `- **Status:** ${project.status} | **Priority:** ${project.priority} | **Progress:** ${project.progress}%`,
      `- **Task Throughput:** ${completed} of ${total} tasks completed (${overdue.length} overdue).`,
      overdue.length > 0
        ? `- **Immediate Attention:** ${overdue.map((t) => `${t.code} (${t.title})`).join(', ')}`
        : `- **Schedule Health:** No overdue tasks currently recorded.`,
      `- **Milestones Tracked:** ${project.milestones.length}`,
    ].join('\n');

    return {
      provider: 'heuristic-fallback',
      configured: Boolean(env.GEMINI_API_KEY),
      model: env.GEMINI_MODEL,
      content: fallback,
      notice: gemini.notice,
    };
  },

  async generateTaskDescription(
    organizationId: string,
    input: { title: string; projectId?: string; context?: string }
  ): Promise<AiResult> {
    let projectContext = '';
    if (input.projectId) {
      const proj = await prisma.project.findFirst({
        where: { id: input.projectId, organizationId },
        select: { name: true, key: true, description: true },
      });
      if (proj) {
        projectContext = `Project: ${proj.name} (${proj.key}) - ${proj.description ?? ''}`;
      }
    }

    const prompt = [
      `Write a concise, engineering-grade task specification for "${input.title}".`,
      projectContext,
      input.context ? `Additional context: ${input.context}` : '',
      `Include: Objective, Technical Scope, and Acceptance Criteria (3-4 bullet points).`,
    ]
      .filter(Boolean)
      .join('\n');

    const gemini = await callGemini(prompt);
    if (gemini.text) {
      return {
        provider: 'gemini',
        configured: true,
        model: env.GEMINI_MODEL,
        content: gemini.text,
      };
    }

    const fallback = [
      `Objective: Deliver "${input.title}" with full tenant isolation, automated validation, and observability.`,
      projectContext ? `Context: ${projectContext}` : '',
      `Acceptance Criteria:`,
      `1. Implementation adheres to strict TypeScript and existing architecture boundaries.`,
      `2. Input validation, error states, and role-based authorization checks are verified.`,
      `3. Automated tests cover nominal and failure paths.`,
    ]
      .filter(Boolean)
      .join('\n');

    return {
      provider: 'heuristic-fallback',
      configured: Boolean(env.GEMINI_API_KEY),
      model: env.GEMINI_MODEL,
      content: fallback,
      notice: gemini.notice,
    };
  },

  async summarizeDiscussion(organizationId: string, discussionId: string): Promise<AiResult> {
    const discussion = await prisma.discussion.findFirst({
      where: { id: discussionId, organizationId },
      include: {
        author: { select: { firstName: true, lastName: true } },
        comments: {
          include: { author: { select: { firstName: true, lastName: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!discussion) {
      throw new AppError(404, 'NOT_FOUND', 'Discussion not found');
    }

    const transcript = [
      `Topic: ${discussion.title}`,
      `Opener (${discussion.author.firstName} ${discussion.author.lastName}): ${discussion.content}`,
      ...discussion.comments.map(
        (c) => `Reply (${c.author.firstName} ${c.author.lastName}): ${c.content}`
      ),
    ].join('\n');

    const prompt = `Summarize the following team discussion into Key Decisions, Open Questions, and Action Items:\n\n${transcript}`;
    const gemini = await callGemini(prompt);

    if (gemini.text) {
      return {
        provider: 'gemini',
        configured: true,
        model: env.GEMINI_MODEL,
        content: gemini.text,
      };
    }

    const fallback = [
      `### Discussion Digest: ${discussion.title}`,
      `- **Participants:** ${1 + discussion.comments.length} contributions recorded.`,
      `- **Core Topic:** ${discussion.content.slice(0, 180)}`,
      `- **Latest Reply:** ${
        discussion.comments.length > 0
          ? discussion.comments[discussion.comments.length - 1].content.slice(0, 160)
          : 'No replies yet.'
      }`,
    ].join('\n');

    return {
      provider: 'heuristic-fallback',
      configured: Boolean(env.GEMINI_API_KEY),
      model: env.GEMINI_MODEL,
      content: fallback,
      notice: gemini.notice,
    };
  },

  async suggestTaskPriority(input: {
    title: string;
    description?: string;
    dueDate?: string;
  }): Promise<AiResult> {
    const prompt = [
      `Analyze this task and recommend a priority from [LOW, MEDIUM, HIGH, CRITICAL] with a 2-sentence justification.`,
      `Title: ${input.title}`,
      input.description ? `Description: ${input.description}` : '',
      input.dueDate ? `Due Date: ${input.dueDate}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const gemini = await callGemini(prompt);
    if (gemini.text) {
      return {
        provider: 'gemini',
        configured: true,
        model: env.GEMINI_MODEL,
        content: gemini.text,
      };
    }

    const text = `${input.title} ${input.description ?? ''}`.toLowerCase();
    let suggested = 'MEDIUM';
    let reason = 'Standard feature or operational task with normal delivery cadence.';

    if (/security|outage|failover|auth|rotation|critical|incident|prod/.test(text)) {
      suggested = 'CRITICAL';
      reason = 'Keywords indicate security, production reliability, or core infrastructure risk.';
    } else if (/deadline|blocker|performance|index|audit|compliance/.test(text)) {
      suggested = 'HIGH';
      reason = 'Impacts delivery milestones, compliance posture, or system latency.';
    }

    return {
      provider: 'heuristic-fallback',
      configured: Boolean(env.GEMINI_API_KEY),
      model: env.GEMINI_MODEL,
      content: `Recommended Priority: **${suggested}**\nReason: ${reason}`,
      notice: gemini.notice,
    };
  },

  async analyzeProjectDelays(organizationId: string, projectId?: string): Promise<AiResult> {
    const now = new Date();
    const tasks = await prisma.task.findMany({
      where: {
        organizationId,
        ...(projectId ? { projectId } : {}),
        status: { not: TaskStatus.COMPLETED },
      },
      include: {
        project: { select: { key: true, name: true } },
        assignee: { select: { firstName: true, lastName: true } },
        blockedBy: {
          include: { dependsOn: { select: { code: true, status: true } } },
        },
      },
    });

    const overdue = tasks.filter((t) => t.dueDate && t.dueDate < now);
    const blocked = tasks.filter((t) =>
      t.blockedBy.some((dep) => dep.dependsOn.status !== TaskStatus.COMPLETED)
    );

    const prompt = [
      `Analyze schedule delay risks across ${tasks.length} open tasks.`,
      `Overdue tasks (${overdue.length}): ${overdue.map((t) => `${t.code}: ${t.title}`).join('; ') || 'None'}`,
      `Blocked tasks (${blocked.length}): ${blocked.map((t) => `${t.code}: ${t.title}`).join('; ') || 'None'}`,
      `Provide actionable mitigation recommendations.`,
    ].join('\n');

    const gemini = await callGemini(prompt);
    if (gemini.text) {
      return {
        provider: 'gemini',
        configured: true,
        model: env.GEMINI_MODEL,
        content: gemini.text,
      };
    }

    const fallback = [
      `### Delay & Bottleneck Analysis`,
      `- **Open Tasks Analyzed:** ${tasks.length}`,
      `- **Overdue Tasks:** ${overdue.length} ${overdue.length ? `(${overdue.map((t) => t.code).join(', ')})` : ''}`,
      `- **Dependency-Blocked Tasks:** ${blocked.length} ${blocked.length ? `(${blocked.map((t) => t.code).join(', ')})` : ''}`,
      overdue.length > 0 || blocked.length > 0
        ? `- **Recommendation:** Unblock upstream dependencies first and rebalance overdue CRITICAL/HIGH items across available team capacity.`
        : `- **Recommendation:** Delivery cadence is healthy with zero overdue or dependency-blocked items.`,
    ].join('\n');

    return {
      provider: 'heuristic-fallback',
      configured: Boolean(env.GEMINI_API_KEY),
      model: env.GEMINI_MODEL,
      content: fallback,
      notice: gemini.notice,
    };
  },
};

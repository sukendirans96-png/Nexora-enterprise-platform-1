# NEXORA — Enterprise Workflow & Project Intelligence Platform

NEXORA is a multi-tenant Enterprise SaaS platform built with **React, TypeScript, Tailwind CSS, Node.js, Express, Socket.IO, PostgreSQL, Prisma ORM, Redis, BullMQ, and Google Gemini AI**.

## Core Modules

- **Authentication & Security**: Registration, login, logout, password reset, email verification, rotating refresh tokens with reuse detection, Helmet, rate limiting, and Zod validation.
- **Multi-Tenant Organizations & RBAC**: Strict tenant isolation (`X-Organization-Id`), 5-tier role hierarchy (`SUPER_ADMIN`, `ORG_ADMIN`, `PROJECT_MANAGER`, `TEAM_LEADER`, `EMPLOYEE`), departments, and member invitations.
- **Executive Dashboard**: Real-time database KPIs, 7-day task velocity charts, workflow distribution, upcoming deadlines, team performance, and audit activity logs.
- **Project & Task Management**: Full project lifecycle, milestones, subtasks, task dependencies, file attachments, comments with `@mentions`, search, filtering, sorting, and pagination.
- **Real-Time Kanban Board**: 5-stage drag-and-drop board (`BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `COMPLETED`) with optimistic updates, PostgreSQL persistence, and Socket.IO sync.
- **Collaboration & Notifications**: Teams, threaded discussions, activity history, real-time notifications, and BullMQ deadline reminder jobs.
- **Analytics & Reporting**: Portfolio performance, employee workload, overdue analysis, RFC-4180 CSV export, and PDF executive reports.
- **AI Productivity Assistant**: Server-side Gemini integration for project summaries, task specifications, discussion digests, priority suggestions, and delay insights, with graceful fallback when `GEMINI_API_KEY` is unconfigured.

## Quick Start

See [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) for local and Docker instructions, [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) for REST endpoints, and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for system design.

```bash
cp .env.example .env
docker compose up -d --build
```

## License

MIT — see [LICENSE](LICENSE).

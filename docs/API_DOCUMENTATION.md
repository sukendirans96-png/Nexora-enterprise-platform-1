# NEXORA — REST & WebSocket API Documentation

Base URL: `/api/v1`

All authenticated tenant-scoped requests accept:
- `Authorization: Bearer <accessToken>` (or `nexora_access_token` HTTP cookie)
- `X-Organization-Id: <organizationUuid>`

## Standard Response Envelope

Success:
```json
{ "success": true, "data": {}, "message": "Optional message", "meta": { "page": 1, "limit": 12, "total": 40, "totalPages": 4 } }
```

Error:
```json
{ "success": false, "error": { "code": "ERROR_CODE", "message": "Human readable message" } }
```

## Endpoints

### Health
- `GET /health` — Service & dependency health check.

### Authentication (`/auth`)
- `POST /auth/register` — Register user & create workspace (or accept invitation token).
- `POST /auth/login` — Authenticate and receive JWT access + refresh tokens.
- `POST /auth/refresh` — Rotate refresh token with reuse detection.
- `POST /auth/logout` — Revoke refresh token & clear session cookie.
- `POST /auth/forgot-password` — Issue password reset token.
- `POST /auth/reset-password` — Complete password reset.
- `POST /auth/verify-email` — Verify email token.
- `GET /auth/me` — Get authenticated profile and memberships.

### Organizations (`/organizations`)
- `GET /organizations` — List organizations user belongs to.
- `POST /organizations` — Create a new organization.
- `GET /organizations/current` — Active tenant details.
- `PATCH /organizations/current` — Update org settings (`ORG_ADMIN+`).
- `GET /organizations/members` | `PATCH /organizations/members/:id` | `DELETE /organizations/members/:id`
- `GET /organizations/departments` | `POST /organizations/departments` | `DELETE /organizations/departments/:id`
- `GET /organizations/invitations` | `POST /organizations/invitations` | `DELETE /organizations/invitations/:id`

### Dashboard & Analytics
- `GET /dashboard/metrics` — Real-time KPIs, velocity series, deadlines, team performance.
- `GET /analytics/overview` — Portfolio, workload, priority & overdue metrics.
- `GET /analytics/export/csv` — Download CSV task report.
- `GET /analytics/export/pdf` — Download formatted PDF executive report.

### Projects (`/projects`)
- `GET /projects` | `POST /projects` (`PROJECT_MANAGER+`) | `GET /projects/:id` | `PATCH /projects/:id` | `DELETE /projects/:id` (`ORG_ADMIN+`)
- `POST /projects/:id/members` | `DELETE /projects/:id/members/:userId`
- `POST /projects/:id/milestones` | `PATCH /projects/:id/milestones/:milestoneId`

### Tasks & Kanban (`/tasks`)
- `GET /tasks` (filterable, searchable, sortable, paginated)
- `GET /tasks/kanban` — Grouped by `BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `COMPLETED`
- `POST /tasks` | `GET /tasks/:id` | `PATCH /tasks/:id` | `PATCH /tasks/:id/move` | `DELETE /tasks/:id` (`TEAM_LEADER+`)
- `POST /tasks/:id/subtasks` | `PATCH /tasks/:id/subtasks/:subtaskId` | `DELETE /tasks/:id/subtasks/:subtaskId`
- `POST /tasks/:id/dependencies` | `DELETE /tasks/:id/dependencies/:dependencyId`
- `POST /tasks/:id/comments` | `POST /tasks/:id/attachments`

### Collaboration, Notifications, Settings, AI
- `GET /collaboration/teams` | `POST /collaboration/teams` | `POST /collaboration/teams/:id/members`
- `GET /collaboration/discussions` | `POST /collaboration/discussions` | `POST /collaboration/discussions/:id/replies`
- `GET /collaboration/activity`
- `GET /notifications` | `PATCH /notifications/:id/read` | `PATCH /notifications/read-all`
- `GET /settings` | `PATCH /settings/profile` | `POST /settings/avatar` | `POST /settings/password` | `PATCH /settings/preferences` | `DELETE /settings/sessions/:id`
- `GET /ai/status` | `POST /ai/project-summary` | `POST /ai/task-description` | `POST /ai/discussion-summary` | `POST /ai/suggest-priority` | `POST /ai/delay-insights`

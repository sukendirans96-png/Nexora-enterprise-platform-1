# NEXORA — Database Architecture

## 1. Engine & ORM

- **Database**: PostgreSQL 16
- **ORM**: Prisma ORM (`backend/prisma/schema.prisma`)
- **Initial Migration**: `backend/prisma/migrations/20261207000000_init/migration.sql`
- **Seed Script**: `backend/prisma/seed.ts`

## 2. Entity Catalog

| Table | Purpose | Key Constraints / Indexes |
| --- | --- | --- |
| `Users` | Platform user accounts & credentials | `email` unique, `isActive` index |
| `Organizations` | Tenant workspaces | `slug` unique |
| `OrganizationMembers` | User-to-Org membership, RBAC role & department | `(organizationId, userId)` unique |
| `OrganizationInvitations` | Email invitations with expiry & token | `token` unique, `(organizationId, email)` index |
| `Departments` | Organizational departments | `(organizationId, code)` unique |
| `Teams` / `TeamMembers` | Delivery squads & team leads | `(organizationId, name)` unique, `(teamId, userId)` unique |
| `Projects` / `ProjectMembers` | Tenant projects, priority, progress, members | `(organizationId, key)` unique, `(projectId, userId)` unique |
| `Milestones` | Project delivery milestones | `projectId`, `dueDate` indexes |
| `Tasks` | Work items, Kanban status/position, due dates | `(projectId, code)` unique, `(projectId, status, position)` index |
| `Subtasks` | Task checklist items | `taskId` index |
| `TaskDependencies` | Blocking task relationships | `(taskId, dependsOnId)` unique |
| `Discussions` | Team/project discussion threads | `organizationId`, `projectId`, `teamId` indexes |
| `Comments` | Task & discussion comments with `@mentions` | `taskId`, `discussionId` indexes |
| `Attachments` | Sanitized task file upload metadata | `taskId` index |
| `Notifications` | Real-time & historical user alerts | `(userId, isRead, createdAt)` index |
| `ActivityLogs` | Tenant-scoped audit trail | `(organizationId, createdAt)` index |
| `RefreshTokens` | Hashed refresh token lifecycle & revocation | `tokenHash` unique, `userId` index |
| `AuthTokens` | Email verification & password reset tokens | `tokenHash` unique |
| `UserPreferences` | Theme, notification toggles, default org | `userId` unique |

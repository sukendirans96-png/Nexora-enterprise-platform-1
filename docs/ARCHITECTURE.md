# NEXORA — System Architecture

## 1. High-Level Overview

NEXORA is a multi-tenant Enterprise Workflow & Project Intelligence Platform structured as a TypeScript monorepo (`frontend/` + `backend/` + `docker/` + `docs/`).

```
+----------------------+        HTTPS / REST        +---------------------------+
|  React 18 + Vite     | -------------------------> |  Express.js REST API      |
|  TanStack Query v5   | <------------------------- |  Zod + Helmet + RBAC      |
|  Tailwind + Recharts |                            +-------------+-------------+
|  Socket.IO Client    | <====== WebSockets ======> |  Socket.IO Server         |
+----------------------+                            +------+------------+-------+
                                                           |            |
                                                    Prisma ORM      BullMQ / ioredis
                                                           |            |
                                                    +------v----+  +----v-----+
                                                    | PostgreSQL|  |  Redis   |
                                                    +-----------+  +----------+
```

## 2. Backend Layered Architecture (`backend/src/`)

- **Routes (`routes/`)**: Endpoint registration, rate limiting, `authenticate`, `requireTenant`, `requireMinRole`, and Zod `validate` middleware.
- **Controllers (`controllers/`)**: HTTP request/response marshaling using `asyncHandler` and standardized `sendSuccess` envelopes.
- **Services (`services/`)**: Business logic, Prisma `$transaction` boundaries, project progress recalculation, Socket.IO broadcasts, and Gemini AI orchestration.
- **Repositories (`repositories/`)**: Tenant-scoped Prisma queries and projections.
- **Middleware (`middleware/`)**: JWT authentication, 5-tier RBAC hierarchy, `X-Organization-Id` tenant isolation, Multer upload sanitization, and centralized `errorHandler`.
- **Jobs & Sockets (`jobs/`, `sockets/`)**: BullMQ email & hourly deadline-reminder queues with graceful fallback when Redis is absent; authenticated Socket.IO rooms (`user:<id>`, `org:<id>`, `project:<id>`).

## 3. Frontend Architecture (`frontend/src/`)

- **Contexts (`contexts/`)**: `AuthContext` (session lifecycle & active organization), `ThemeContext` (Dark/Light mode), `SocketContext` (real-time cache invalidation + toast triggers), `ToastContext`.
- **Services (`services/`)**: Typed Axios client with automatic single-flight JWT refresh-token rotation and `X-Organization-Id` tenant injection.
- **Pages (`pages/`)**: Auth suite, Executive Dashboard, Projects & Milestones, Tasks, Drag-and-Drop Kanban, Teams & Discussions, Organization Governance, Analytics & CSV/PDF Export, Notifications, AI Assistant, and User Settings.

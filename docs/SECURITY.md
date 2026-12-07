# NEXORA — Security Architecture

## 1. Authentication & Token Lifecycle
- Passwords hashed with `bcryptjs` (`BCRYPT_ROUNDS=12`).
- Short-lived JWT access tokens (`15m`) paired with rotating refresh tokens (`7d`) stored as SHA-256 hashes in `RefreshTokens`.
- **Refresh Token Reuse Detection**: Replaying a previously revoked refresh token immediately revokes all active refresh tokens for that user.
- HTTP-only `SameSite=Lax` cookies (`COOKIE_SECURE=true` in production).

## 2. Authorization & Multi-Tenant Isolation
- **5-Tier RBAC Hierarchy**: `SUPER_ADMIN` > `ORG_ADMIN` > `PROJECT_MANAGER` > `TEAM_LEADER` > `EMPLOYEE`.
- Enforced server-side via `requireMinRole()` and `authorizeRoles()` middleware.
- **Tenant Isolation**: `requireTenant` validates `X-Organization-Id` against `OrganizationMembers` and denies cross-tenant access with HTTP `403 TENANT_ACCESS_DENIED`. Every project, task, team, discussion, and analytics query filters explicitly by `organizationId`.

## 3. Transport, Input & Upload Controls
- `helmet()` security headers, strict `CORS_ORIGIN` allowlist, and `express-rate-limit` on global and `/auth/*` routes.
- All inputs validated and stripped via Zod schemas before reaching services.
- File uploads restricted by MIME type, file extension allowlist, randomized UUID filenames, and `MAX_FILE_SIZE_MB` size cap.
- Parameterized database queries via Prisma ORM eliminate SQL injection risk.
- Gemini API key resides strictly server-side (`process.env.GEMINI_API_KEY`) and is never sent to the browser.

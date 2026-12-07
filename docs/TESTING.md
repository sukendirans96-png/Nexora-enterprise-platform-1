# NEXORA — Testing Strategy & Suites

## 1. Test Frameworks
- **Backend Unit & API Integration**: Vitest + Supertest (`backend/tests/`)
- **Frontend Unit & Component Tests**: Vitest + React Testing Library (`frontend/src/tests/`)
- **End-to-End Browser Tests**: Playwright (`frontend/e2e/`)

## 2. Running Tests

```bash
# Backend tests
cd backend && npm test

# Frontend component/unit tests
cd frontend && npm test

# Playwright E2E tests (with frontend & backend running)
cd frontend && npm run test:e2e
```

## 3. Covered Scenarios
- `backend/tests/utils.test.ts`: Password hashing, JWT signing/verification, RBAC hierarchy weights, CSV escaping, pagination, `@mention` extraction.
- `backend/tests/auth.test.ts`: Health check, registration password policy validation, invalid login rejection, valid login token issuance.
- `backend/tests/rbac-tenant.test.ts`: Unauthenticated 401 guard, cross-tenant `403 TENANT_ACCESS_DENIED` isolation, `EMPLOYEE` blocked from `PROJECT_MANAGER+` endpoints, 404 route handling.
- `frontend/src/tests/utils.test.ts` & `LoginPage.test.tsx`: UI utility functions, RBAC helpers, badge tone mapping, and LoginPage form interaction.
- `frontend/e2e/nexora.spec.ts`: Login, registration navigation, demo sign-in, and dashboard verification.

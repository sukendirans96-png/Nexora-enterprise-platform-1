# NEXORA — Production Deployment Guide

## 1. Pre-Deployment Checklist
- Generate 64-character cryptographic random strings for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `COOKIE_SECRET`.
- Set `NODE_ENV=production` and `COOKIE_SECURE=true` behind HTTPS/TLS termination.
- Configure `CORS_ORIGIN` and `APP_URL` to your exact production frontend domain.
- Supply `DATABASE_URL` (PostgreSQL), `REDIS_URL` (Redis), SMTP credentials, and `GEMINI_API_KEY`.

## 2. Container Deployment (Docker Compose / Kubernetes / Cloud PaaS)
- `docker/backend.Dockerfile` runs a multi-stage build, drops root privileges (`nexora` user), runs `npx prisma migrate deploy`, and exposes `/api/v1/health` for orchestrator health checks.
- `docker/frontend.Dockerfile` builds the Vite bundle and serves static assets via Nginx (`docker/nginx.conf`) with `/api/`, `/socket.io/`, and `/uploads/` proxied cleanly.
- `render.yaml` provides an infrastructure-as-code blueprint for one-click deployment on Render.

## 3. CI/CD Pipelines
- `.github/workflows/ci.yml` executes Prisma generation, TypeScript type checking, ESLint, production builds, and Vitest test suites on every push and pull request.
- `.github/workflows/cd.yml` validates container builds on version tags (`v*.*.*`).

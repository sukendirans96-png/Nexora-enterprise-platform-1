# NEXORA — Local Setup Guide

## Prerequisites
- Node.js >= 20.0.0 and npm >= 10.0.0
- PostgreSQL 15+ (or Docker)
- Redis 7+ (optional; BullMQ queues automatically fall back to direct execution when Redis is unavailable)

## Option A: Docker Compose (Recommended)

```bash
cp .env.example .env
docker compose up -d --build
# Seed demo data inside backend container:
docker compose exec backend npx tsx prisma/seed.ts
```

Access the application at `http://localhost:8080` (API at `http://localhost:4000/api/v1`).

## Option B: Local Development

1. **Configure Environment**:
   ```bash
   cp .env.example backend/.env
   cp .env.example frontend/.env
   ```
   Update `DATABASE_URL` in `backend/.env` to match your local PostgreSQL instance.

2. **Install Dependencies**:
   ```bash
   npm run install:all
   ```

3. **Initialize Database & Seed**:
   ```bash
   cd backend
   npx prisma generate
   npx prisma migrate deploy
   npm run prisma:seed
   ```

4. **Start Development Servers**:
   ```bash
   # Terminal 1 (Backend)
   npm run dev:backend

   # Terminal 2 (Frontend)
   npm run dev:frontend
   ```

5. **Demo Credentials**:
   - **Org Admin**: `elena.vance@nexora.io` / `NexoraDemo!2026`
   - **Super Admin**: `alex.mercer@nexora.io` / `NexoraDemo!2026`
   - **Project Manager**: `marcus.chen@nexora.io` / `NexoraDemo!2026`
   - **Team Leader**: `priya.sharma@nexora.io` / `NexoraDemo!2026`
   - **Employee**: `daniel.okafor@nexora.io` / `NexoraDemo!2026`

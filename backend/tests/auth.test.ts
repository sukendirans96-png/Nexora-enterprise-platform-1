import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';
import { hashPassword } from '../src/utils/password';

vi.mock('../src/config/database', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    organization: {
      create: vi.fn(),
    },
    organizationMember: {
      create: vi.fn(),
    },
    userPreference: {
      create: vi.fn(),
    },
    authToken: {
      create: vi.fn(),
    },
    refreshToken: {
      create: vi.fn(),
      update: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
    $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
  },
}));

describe('Auth & Validation API Integration', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/v1/health returns healthy status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('nexora-backend');
  });

  it('POST /api/v1/auth/register rejects weak passwords with 400 VALIDATION_ERROR', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'weak@nexora.io',
      password: '123',
      firstName: 'Test',
      lastName: 'User',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/v1/auth/login rejects invalid credentials with 401', async () => {
    const validHash = await hashPassword('CorrectPass!1');
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: '11111111-1111-1111-1111-111111111111',
      email: 'elena.vance@nexora.io',
      passwordHash: validHash,
      firstName: 'Elena',
      lastName: 'Vance',
      isActive: true,
      globalRole: 'ORG_ADMIN',
    } as never);

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'elena.vance@nexora.io',
      password: 'WrongPassword!1',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('POST /api/v1/auth/login issues access & refresh tokens for valid user', async () => {
    const validHash = await hashPassword('NexoraDemo!2026');
    const userId = '11111111-1111-1111-1111-111111111111';

    vi.mocked(prisma.user.findUnique)
      .mockResolvedValueOnce({
        id: userId,
        email: 'elena.vance@nexora.io',
        passwordHash: validHash,
        firstName: 'Elena',
        lastName: 'Vance',
        isActive: true,
        globalRole: 'ORG_ADMIN',
      } as never)
      .mockResolvedValueOnce({
        id: userId,
        email: 'elena.vance@nexora.io',
        firstName: 'Elena',
        lastName: 'Vance',
        globalRole: 'ORG_ADMIN',
        organizationMemberships: [],
      } as never);

    vi.mocked(prisma.user.update).mockResolvedValue({ id: userId } as never);
    vi.mocked(prisma.refreshToken.create).mockResolvedValue({
      id: '22222222-2222-2222-2222-222222222222',
      userId,
    } as never);
    vi.mocked(prisma.refreshToken.update).mockResolvedValue({} as never);

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'elena.vance@nexora.io',
      password: 'NexoraDemo!2026',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeTruthy();
  });
});

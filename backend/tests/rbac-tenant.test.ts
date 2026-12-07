import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@prisma/client';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';
import { signAccessToken } from '../src/utils/jwt';

vi.mock('../src/config/database', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    organizationMember: { findUnique: vi.fn(), findFirst: vi.fn() },
    userPreference: { findUnique: vi.fn() },
    project: { findMany: vi.fn(), count: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn() },
    task: { findMany: vi.fn(), count: vi.fn(), findFirst: vi.fn() },
    notification: { findMany: vi.fn(), count: vi.fn() },
  },
}));

describe('RBAC & Multi-Tenant Isolation Enforcement', () => {
  const app = createApp();
  const orgA = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const orgB = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  const employeeId = '33333333-3333-3333-3333-333333333333';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated requests to protected routes with 401', async () => {
    const res = await request(app).get('/api/v1/projects');
    expect(res.status).toBe(401);
  });

  it('denies cross-tenant access with 403 TENANT_ACCESS_DENIED when user is not in requested organization', async () => {
    const token = signAccessToken({
      sub: employeeId,
      email: 'daniel.okafor@nexora.io',
      globalRole: Role.EMPLOYEE,
      firstName: 'Daniel',
      lastName: 'Okafor',
    });

    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: employeeId,
      email: 'daniel.okafor@nexora.io',
      firstName: 'Daniel',
      lastName: 'Okafor',
      globalRole: Role.EMPLOYEE,
      isActive: true,
    } as never);

    vi.mocked(prisma.organizationMember.findUnique).mockResolvedValue(null);

    const res = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgB);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('TENANT_ACCESS_DENIED');
  });

  it('blocks EMPLOYEE from creating projects (requires PROJECT_MANAGER+) with 403 FORBIDDEN', async () => {
    const token = signAccessToken({
      sub: employeeId,
      email: 'daniel.okafor@nexora.io',
      globalRole: Role.EMPLOYEE,
      firstName: 'Daniel',
      lastName: 'Okafor',
    });

    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: employeeId,
      email: 'daniel.okafor@nexora.io',
      firstName: 'Daniel',
      lastName: 'Okafor',
      globalRole: Role.EMPLOYEE,
      isActive: true,
    } as never);

    vi.mocked(prisma.organizationMember.findUnique).mockResolvedValue({
      id: 'mem-1',
      organizationId: orgA,
      userId: employeeId,
      role: Role.EMPLOYEE,
    } as never);

    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgA)
      .send({
        name: 'Unauthorized Project',
        key: 'UNAUTH',
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 404 ROUTE_NOT_FOUND for unknown API paths', async () => {
    const res = await request(app).get('/api/v1/nonexistent-endpoint');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});

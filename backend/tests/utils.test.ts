import { describe, expect, it } from 'vitest';
import { Role } from '@prisma/client';
import { hasMinimumRole } from '../src/middleware/authorize';
import { generateCsv } from '../src/utils/csv';
import { hashToken, signAccessToken, verifyAccessToken } from '../src/utils/jwt';
import { buildPaginationMeta, parsePagination } from '../src/utils/pagination';
import { hashPassword, verifyPassword } from '../src/utils/password';
import { extractMentions } from '../src/utils/response';

describe('NEXORA Core Security & Utility Unit Tests', () => {
  it('hashes and verifies passwords securely with bcrypt', async () => {
    const hash = await hashPassword('NexoraTest!2026');
    expect(hash).not.toBe('NexoraTest!2026');
    expect(await verifyPassword('NexoraTest!2026', hash)).toBe(true);
    expect(await verifyPassword('WrongPassword!1', hash)).toBe(false);
  });

  it('signs and verifies JWT access tokens', () => {
    const token = signAccessToken({
      sub: 'user-123',
      email: 'test@nexora.io',
      globalRole: Role.PROJECT_MANAGER,
      firstName: 'Test',
      lastName: 'User',
    });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('user-123');
    expect(decoded.globalRole).toBe(Role.PROJECT_MANAGER);
    expect(decoded.type).toBe('access');
  });

  it('enforces RBAC role hierarchy weights accurately', () => {
    expect(hasMinimumRole(Role.SUPER_ADMIN, Role.ORG_ADMIN)).toBe(true);
    expect(hasMinimumRole(Role.ORG_ADMIN, Role.PROJECT_MANAGER)).toBe(true);
    expect(hasMinimumRole(Role.PROJECT_MANAGER, Role.TEAM_LEADER)).toBe(true);
    expect(hasMinimumRole(Role.EMPLOYEE, Role.TEAM_LEADER)).toBe(false);
    expect(hasMinimumRole(Role.TEAM_LEADER, Role.PROJECT_MANAGER)).toBe(false);
  });

  it('generates RFC-4180 compliant CSV output', () => {
    const csv = generateCsv(['Key', 'Title'], [['CTE-1', 'Fix "critical" bug, urgent']]);
    expect(csv).toBe('Key,Title\r\nCTE-1,"Fix ""critical"" bug, urgent"');
  });

  it('calculates pagination metadata and extracts @mentions', () => {
    const params = parsePagination('2', '10');
    expect(params).toEqual({ page: 2, limit: 10, skip: 10 });
    expect(buildPaginationMeta(2, 10, 25)).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
      hasNext: true,
      hasPrev: true,
    });
    expect(extractMentions('Ping @Elena.Vance and @daniel.okafor please')).toEqual([
      'elena.vance',
      'daniel.okafor',
    ]);
    expect(hashToken('sample')).toHaveLength(64);
  });
});

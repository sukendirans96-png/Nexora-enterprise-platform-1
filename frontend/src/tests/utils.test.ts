import { describe, expect, it } from 'vitest';
import { priorityToTone, statusToTone } from '../components/common/Badge';
import { formatBytes, getInitials, hasMinRole } from '../utils';

describe('Frontend Utilities & Design Tokens', () => {
  it('computes user initials and file sizes accurately', () => {
    expect(getInitials('Elena', 'Vance')).toBe('EV');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
  });

  it('evaluates RBAC minimum role guards correctly', () => {
    expect(hasMinRole('ORG_ADMIN', 'PROJECT_MANAGER')).toBe(true);
    expect(hasMinRole('EMPLOYEE', 'TEAM_LEADER')).toBe(false);
    expect(hasMinRole(undefined, 'EMPLOYEE')).toBe(false);
  });

  it('maps statuses and priorities to semantic badge tones', () => {
    expect(statusToTone('COMPLETED')).toBe('green');
    expect(statusToTone('IN_PROGRESS')).toBe('blue');
    expect(priorityToTone('CRITICAL')).toBe('red');
    expect(priorityToTone('HIGH')).toBe('rose');
  });
});

import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { Role } from '../types';
import { hasMinRole } from '../utils';

export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export function usePermissions() {
  const { activeRole } = useAuth();
  return {
    role: activeRole,
    canManageOrg: hasMinRole(activeRole, 'ORG_ADMIN'),
    canManageProjects: hasMinRole(activeRole, 'PROJECT_MANAGER'),
    canLeadTeam: hasMinRole(activeRole, 'TEAM_LEADER'),
    canAtLeast: (minRole: Role) => hasMinRole(activeRole, minRole),
  };
}

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authService } from '../services';
import { ACCESS_TOKEN_KEY, ACTIVE_ORG_KEY, REFRESH_TOKEN_KEY } from '../services/api';
import type { AuthenticatedUser, Organization, Role } from '../types';

interface AuthContextValue {
  user: AuthenticatedUser | null;
  activeOrganization: Organization | null;
  activeRole: Role | undefined;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    organizationName?: string;
    invitationToken?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  switchOrganization: (orgId: string) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [activeOrgId, setActiveOrgId] = useState<string | null>(() =>
    localStorage.getItem(ACTIVE_ORG_KEY)
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const syncDefaultOrg = useCallback((loadedUser: AuthenticatedUser | null) => {
    if (!loadedUser || loadedUser.organizationMemberships.length === 0) {
      localStorage.removeItem(ACTIVE_ORG_KEY);
      setActiveOrgId(null);
      return;
    }

    const stored = localStorage.getItem(ACTIVE_ORG_KEY);
    const hasStored = loadedUser.organizationMemberships.some((m) => m.organizationId === stored);
    if (hasStored && stored) {
      setActiveOrgId(stored);
      return;
    }

    const preferredId = loadedUser.preferences?.defaultOrganizationId;
    const hasPreferred = loadedUser.organizationMemberships.some(
      (m) => m.organizationId === preferredId
    );
    const nextOrgId = hasPreferred && preferredId
      ? preferredId
      : loadedUser.organizationMemberships[0].organizationId;

    localStorage.setItem(ACTIVE_ORG_KEY, nextOrgId);
    setActiveOrgId(nextOrgId);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const me = await authService.me();
      setUser(me);
      syncDefaultOrg(me);
    } catch {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [syncDefaultOrg]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await authService.login(email, password);
      localStorage.setItem(ACCESS_TOKEN_KEY, result.accessToken);
      localStorage.setItem(REFRESH_TOKEN_KEY, result.refreshToken);
      setUser(result.user);
      syncDefaultOrg(result.user);
      queryClient.clear();
    },
    [queryClient, syncDefaultOrg]
  );

  const register = useCallback(
    async (payload: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      organizationName?: string;
      invitationToken?: string;
    }) => {
      const result = await authService.register(payload);
      localStorage.setItem(ACCESS_TOKEN_KEY, result.accessToken);
      localStorage.setItem(REFRESH_TOKEN_KEY, result.refreshToken);
      setUser(result.user);
      syncDefaultOrg(result.user);
      queryClient.clear();
    },
    [queryClient, syncDefaultOrg]
  );

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    await authService.logout(refreshToken).catch(() => undefined);
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(ACTIVE_ORG_KEY);
    setUser(null);
    setActiveOrgId(null);
    queryClient.clear();
  }, [queryClient]);

  const switchOrganization = useCallback(
    (orgId: string) => {
      localStorage.setItem(ACTIVE_ORG_KEY, orgId);
      setActiveOrgId(orgId);
      queryClient.invalidateQueries();
    },
    [queryClient]
  );

  const activeMembership = useMemo(() => {
    if (!user) return undefined;
    return (
      user.organizationMemberships.find((m) => m.organizationId === activeOrgId) ??
      user.organizationMemberships[0]
    );
  }, [user, activeOrgId]);

  return (
    <AuthContext.Provider
      value={{
        user,
        activeOrganization: activeMembership?.organization ?? null,
        activeRole: activeMembership?.role ?? user?.globalRole,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
        switchOrganization,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { Role } from '../types';
import { hasMinRole } from '../utils';
import { LoadingSkeleton } from '../components/common/StateViews';

export const ProtectedRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl p-8">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};

export const RoleGuard: React.FC<{ minRole: Role; children: React.ReactNode }> = ({
  minRole,
  children,
}) => {
  const { activeRole } = useAuth();
  if (!hasMinRole(activeRole, minRole)) {
    return <Navigate to="/unauthorized" replace />;
  }
  return <>{children}</>;
};

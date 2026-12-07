import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Columns3,
  Users,
  Building2,
  BarChart3,
  Bell,
  Sparkles,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../utils';
import { NexoraLogo } from '../common/NexoraLogo';

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/kanban', label: 'Kanban Board', icon: Columns3 },
  { to: '/teams', label: 'Teams & Discussions', icon: Users },
  { to: '/organization', label: 'Organization', icon: Building2 },
  { to: '/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/ai-assistant', label: 'AI Assistant', icon: Sparkles },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onClose }) => {
  const { activeOrganization, activeRole } = useAuth();

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-nexora-border bg-nexora-surface transition-transform duration-200 lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-nexora-border px-5">
          <NexoraLogo size="md" />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-nexora-text-muted hover:bg-nexora-elevated lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-3 mt-4 rounded-xl border border-nexora-border bg-nexora-elevated/70 px-3.5 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-nexora-text-muted">
            Active Workspace
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-nexora-text-primary">
            {activeOrganization?.name ?? 'Select Organization'}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-[#8B7CF6]">
            {activeRole?.replace('_', ' ') ?? 'MEMBER'}
          </p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-[#5046E5]/18 text-[#F5F7FF] border border-[#8B7CF6]/30 shadow-[0_0_16px_-6px_rgba(80,70,229,0.5)]'
                    : 'text-nexora-text-muted hover:bg-nexora-elevated hover:text-nexora-text-primary border border-transparent'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0 text-[#8B7CF6]" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-nexora-border p-4">
          <div className="rounded-xl bg-gradient-to-br from-[#1E1B4B]/70 to-[#2078CF]/20 p-3 border border-[#8B7CF6]/20">
            <p className="text-xs font-semibold text-nexora-text-primary">NEXORA Intelligence</p>
            <p className="mt-0.5 text-[11px] text-nexora-text-secondary">
              Multi-tenant RBAC & real-time telemetry active.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Sun,
  Wifi,
  WifiOff,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { useTheme } from '../../contexts/ThemeContext';
import { notificationService } from '../../services';
import { Avatar } from '../common/Avatar';

interface TopbarProps {
  onMenuClick: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onMenuClick }) => {
  const { user, activeOrganization, switchOrganization, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { isConnected } = useSocket();
  const navigate = useNavigate();
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);

  const { data: notifResponse } = useQuery({
    queryKey: ['notifications', 'header', activeOrganization?.id],
    queryFn: () => notificationService.list(1, false),
    enabled: Boolean(activeOrganization?.id),
    refetchInterval: 30000,
  });

  const unreadCount = notifResponse?.data?.unreadCount ?? 0;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-nexora-border bg-nexora-surface/85 px-4 backdrop-blur-md lg:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-nexora-text-muted hover:bg-nexora-elevated lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Organization Switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOrgMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-xl border border-nexora-border bg-nexora-elevated px-3 py-1.5 text-xs font-medium text-nexora-text-primary hover:border-[#8B7CF6]/40"
          >
            <Building2 className="h-3.5 w-3.5 text-[#8B7CF6]" />
            <span className="max-w-[160px] truncate">
              {activeOrganization?.name ?? 'Workspace'}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-nexora-text-muted" />
          </button>

          {orgMenuOpen && user && (
            <div
              className="nexora-card-depth absolute left-0 mt-2 w-64 rounded-xl p-2 shadow-2xl"
              onMouseLeave={() => setOrgMenuOpen(false)}
            >
              <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-nexora-text-muted">
                Switch Organization
              </p>
              {user.organizationMemberships.map((m) => (
                <button
                  key={m.organizationId}
                  type="button"
                  onClick={() => {
                    switchOrganization(m.organizationId);
                    setOrgMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                    m.organizationId === activeOrganization?.id
                      ? 'bg-[#5046E5]/20 text-nexora-text-primary font-semibold'
                      : 'text-nexora-text-muted hover:bg-nexora-elevated hover:text-nexora-text-primary'
                  }`}
                >
                  <span className="truncate">{m.organization.name}</span>
                  <span className="ml-2 text-[10px] text-[#8B7CF6]">{m.role}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div
          title={isConnected ? 'Real-time Socket Connected' : 'Real-time Socket Offline'}
          className="hidden sm:flex items-center gap-1.5 rounded-full border border-nexora-border bg-nexora-elevated px-2.5 py-1 text-[11px] text-nexora-text-muted"
        >
          {isConnected ? (
            <>
              <Wifi className="h-3.5 w-3.5 text-[#6B9071]" />
              <span>Live</span>
            </>
          ) : (
            <>
              <WifiOff className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>Sync</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-xl border border-nexora-border bg-nexora-elevated p-2 text-nexora-text-secondary hover:border-[#8B7CF6]/40"
          aria-label="Toggle color theme"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <Link
          to="/notifications"
          className="relative rounded-xl border border-nexora-border bg-nexora-elevated p-2 text-nexora-text-secondary hover:border-[#8B7CF6]/40"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E97DA6] px-1 text-[10px] font-bold text-[#0B0F1A]">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        {user && (
          <div className="flex items-center gap-2.5 border-l border-nexora-border pl-3">
            <Link to="/settings" className="flex items-center gap-2.5">
              <Avatar
                firstName={user.firstName}
                lastName={user.lastName}
                avatarUrl={user.avatarUrl}
                size="sm"
              />
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold text-nexora-text-primary leading-tight">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-[11px] text-nexora-text-muted leading-tight">
                  {user.jobTitle || user.email}
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl p-2 text-nexora-text-muted hover:bg-[#EF4444]/15 hover:text-[#EF4444]"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

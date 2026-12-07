import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Settings, Shield, Bell, Palette, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { settingsService } from '../../services';
import type { ThemePreference } from '../../types';
import { extractApiError, formatDate } from '../../utils';
import { Avatar } from '../../components/common/Avatar';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Textarea } from '../../components/common/FormFields';
import { LoadingSkeleton } from '../../components/common/StateViews';

export const SettingsPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsService.getAll(),
  });

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [bio, setBio] = useState('');

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  const profileMutation = useMutation({
    mutationFn: () =>
      settingsService.updateProfile({
        firstName: firstName || data?.user.firstName,
        lastName: lastName || data?.user.lastName,
        jobTitle: jobTitle || data?.user.jobTitle || undefined,
        bio: bio || data?.user.bio || undefined,
      }),
    onSuccess: async () => {
      showToast('Profile saved', 'success');
      await refreshUser();
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const avatarMutation = useMutation({
    mutationFn: (file: File) => settingsService.uploadAvatar(file),
    onSuccess: async () => {
      showToast('Profile image updated', 'success');
      await refreshUser();
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const passwordMutation = useMutation({
    mutationFn: () =>
      settingsService.changePassword(passwords.currentPassword, passwords.newPassword),
    onSuccess: () => {
      showToast('Password updated successfully', 'success');
      setPasswords({ currentPassword: '', newPassword: '' });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const prefMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => settingsService.updatePreferences(payload),
    onSuccess: () => {
      showToast('Preferences saved', 'success');
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: (sessionId: string) => settingsService.revokeSession(sessionId),
    onSuccess: () => {
      showToast('Session revoked', 'success');
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
  });

  if (isLoading || !data) return <LoadingSkeleton rows={5} />;

  const { user, activeSessions } = data;
  const prefs = user.preferences;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-nexora-text-primary flex items-center gap-2">
          <Settings className="h-6 w-6 text-[#8B7CF6]" /> User Settings & Security
        </h1>
        <p className="text-sm text-nexora-text-muted">
          Manage your profile, avatar, notification preferences, theme, and active sessions.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile */}
        <Card className="lg:col-span-7 space-y-4">
          <h2 className="text-base font-semibold text-nexora-text-primary">Profile Identity</h2>
          <div className="flex items-center gap-4">
            <Avatar
              firstName={user.firstName}
              lastName={user.lastName}
              avatarUrl={user.avatarUrl}
              size="lg"
            />
            <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-nexora-border bg-nexora-elevated px-3.5 py-2 text-xs font-medium hover:border-[#8B7CF6]/40">
              <Upload className="h-3.5 w-3.5" /> Upload Profile Image
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) avatarMutation.mutate(f);
                }}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="First Name"
              defaultValue={user.firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
            <Input
              label="Last Name"
              defaultValue={user.lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>
          <Input
            label="Job Title"
            defaultValue={user.jobTitle ?? ''}
            onChange={(e) => setJobTitle(e.target.value)}
          />
          <Textarea
            label="Bio"
            rows={3}
            defaultValue={user.bio ?? ''}
            onChange={(e) => setBio(e.target.value)}
          />
          <Button onClick={() => profileMutation.mutate()} isLoading={profileMutation.isPending}>
            Save Profile
          </Button>
        </Card>

        {/* Theme & Notification Preferences */}
        <div className="space-y-6 lg:col-span-5">
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-nexora-text-primary flex items-center gap-2">
              <Palette className="h-4 w-4 text-[#8B7CF6]" /> Appearance Theme
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {(['dark', 'light'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setTheme(mode);
                    prefMutation.mutate({
                      theme: mode.toUpperCase() as ThemePreference,
                    });
                  }}
                  className={`rounded-xl border p-3 text-left text-xs font-semibold capitalize transition-all ${
                    theme === mode
                      ? 'border-[#8B7CF6] bg-[#5046E5]/15 text-nexora-text-primary'
                      : 'border-nexora-border bg-nexora-elevated/40 text-nexora-text-muted'
                  }`}
                >
                  {mode} Enterprise Theme
                </button>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-nexora-text-primary flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#2078CF]" /> Notification Preferences
            </h2>
            {[
              { key: 'inAppNotifications', label: 'Real-time In-App Notifications' },
              { key: 'emailNotifications', label: 'Email Digests & Mentions' },
              { key: 'deadlineReminders', label: '24-Hour Deadline Reminders' },
              { key: 'mentionAlerts', label: 'Direct @Mention Alerts' },
            ].map((item) => {
              const checked = Boolean(prefs?.[item.key as keyof typeof prefs] ?? true);
              return (
                <label key={item.key} className="flex cursor-pointer items-center justify-between text-xs">
                  <span className="text-nexora-text-secondary">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      prefMutation.mutate({ [item.key]: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#5046E5]"
                  />
                </label>
              );
            })}
          </Card>
        </div>
      </div>

      {/* Security & Password */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 space-y-4">
          <h2 className="text-base font-semibold text-nexora-text-primary flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#6B9071]" /> Change Password
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              passwordMutation.mutate();
            }}
            className="space-y-3"
          >
            <Input
              label="Current Password"
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            />
            <Input
              label="New Password"
              type="password"
              required
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            />
            <Button type="submit" isLoading={passwordMutation.isPending}>
              Update Password
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 space-y-3">
          <h2 className="text-base font-semibold text-nexora-text-primary">
            Active Refresh Token Sessions
          </h2>
          <div className="space-y-2">
            {activeSessions.map((sess) => (
              <div
                key={sess.id}
                className="flex items-center justify-between rounded-xl border border-nexora-border bg-nexora-elevated/50 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0 pr-3">
                  <p className="truncate font-medium text-nexora-text-primary">
                    {sess.userAgent || 'Authenticated Browser Session'}
                  </p>
                  <p className="text-[11px] text-nexora-text-muted">
                    IP: {sess.ipAddress || 'Unknown'} · Issued {formatDate(sess.createdAt)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => revokeSessionMutation.mutate(sess.id)}
                >
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

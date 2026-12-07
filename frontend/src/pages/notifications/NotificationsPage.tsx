import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../services';
import { formatRelativeTime } from '../../utils';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { EmptyState, LoadingSkeleton, Pagination } from '../../components/common/StateViews';

export const NotificationsPage: React.FC = () => {
  const { activeOrganization } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', activeOrganization?.id, page, unreadOnly],
    queryFn: () => notificationService.list(page, unreadOnly),
    enabled: Boolean(activeOrganization?.id),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const items = data?.data?.items ?? [];
  const unreadCount = data?.data?.unreadCount ?? 0;
  const meta = data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-nexora-text-primary flex items-center gap-2">
            <Bell className="h-6 w-6 text-[#8B7CF6]" /> Notifications
          </h1>
          <p className="text-sm text-nexora-text-muted">
            Real-time task assignments, mentions, project updates, and deadline alerts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={unreadOnly ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => {
              setUnreadOnly((v) => !v);
              setPage(1);
            }}
          >
            Unread ({unreadCount})
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={unreadCount === 0}
            onClick={() => markAllMutation.mutate()}
            leftIcon={<CheckCheck className="h-4 w-4" />}
          >
            Mark All Read
          </Button>
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-7 w-7" />}
          title="Inbox is clear"
          description="You have no notifications matching this filter."
        />
      ) : (
        <Card className="divide-y divide-nexora-border p-0 overflow-hidden">
          {items.map((item) => (
            <div
              key={item.id}
              className={`flex items-start justify-between gap-4 p-4 transition-colors ${
                item.isRead ? 'opacity-75' : 'bg-[#5046E5]/8'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!item.isRead && <span className="h-2 w-2 rounded-full bg-[#E97DA6]" />}
                  <p className="text-sm font-semibold text-nexora-text-primary">{item.title}</p>
                  <Badge tone="violet">{item.type}</Badge>
                </div>
                <p className="text-xs text-nexora-text-secondary">{item.message}</p>
                <p className="text-[11px] text-nexora-text-muted">
                  {formatRelativeTime(item.createdAt)}
                </p>
              </div>
              {!item.isRead && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => markReadMutation.mutate(item.id)}
                >
                  Mark Read
                </Button>
              )}
            </div>
          ))}
          {meta && (
            <div className="px-4 pb-4">
              <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

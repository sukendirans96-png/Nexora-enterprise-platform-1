import React from 'react';
import { cn, getInitials } from '../../utils';

interface AvatarProps {
  firstName?: string;
  lastName?: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  firstName,
  lastName,
  avatarUrl,
  size = 'md',
  className,
}) => {
  const dims =
    size === 'sm' ? 'h-7 w-7 text-[11px]' : size === 'lg' ? 'h-12 w-12 text-base' : 'h-9 w-9 text-xs';

  const resolvedUrl =
    avatarUrl && avatarUrl.startsWith('/uploads')
      ? `${(import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000').replace(/\/$/, '')}${avatarUrl}`
      : avatarUrl;

  if (resolvedUrl) {
    return (
      <img
        src={resolvedUrl}
        alt={`${firstName ?? ''} ${lastName ?? ''}`.trim()}
        className={cn('rounded-full object-cover ring-1 ring-[#8B7CF6]/40', dims, className)}
      />
    );
  }

  return (
    <div
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5046E5] to-[#2078CF] font-semibold text-[#F5F7FF] ring-1 ring-[#8B7CF6]/40',
        dims,
        className
      )}
    >
      {getInitials(firstName, lastName)}
    </div>
  );
};

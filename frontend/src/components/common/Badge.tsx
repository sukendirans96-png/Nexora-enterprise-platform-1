import React from 'react';
import { cn } from '../../utils';

type BadgeTone = 'violet' | 'blue' | 'green' | 'amber' | 'red' | 'rose' | 'neutral';

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const TONE_MAP: Record<BadgeTone, string> = {
  violet: 'bg-[#5046E5]/18 text-[#C7C1FF] border-[#8B7CF6]/30',
  blue: 'bg-[#2078CF]/18 text-[#7CC4FA] border-[#2078CF]/35',
  green: 'bg-[#6B9071]/20 text-[#9AD1A2] border-[#6B9071]/40',
  amber: 'bg-[#F59E0B]/18 text-[#FCD34D] border-[#F59E0B]/35',
  red: 'bg-[#EF4444]/18 text-[#FCA5A5] border-[#EF4444]/35',
  rose: 'bg-[#E97DA6]/18 text-[#F5B4CE] border-[#E97DA6]/35',
  neutral: 'bg-nexora-elevated text-nexora-text-muted border-nexora-border',
};

export const Badge: React.FC<BadgeProps> = ({ children, tone = 'neutral', className }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
        TONE_MAP[tone],
        className
      )}
    >
      {children}
    </span>
  );
};

export function statusToTone(status: string): BadgeTone {
  switch (status) {
    case 'COMPLETED':
      return 'green';
    case 'ACTIVE':
    case 'IN_PROGRESS':
      return 'blue';
    case 'IN_REVIEW':
      return 'violet';
    case 'ON_HOLD':
    case 'TODO':
      return 'amber';
    case 'MISSED':
      return 'red';
    default:
      return 'neutral';
  }
}

export function priorityToTone(priority: string): BadgeTone {
  switch (priority) {
    case 'CRITICAL':
      return 'red';
    case 'HIGH':
      return 'rose';
    case 'MEDIUM':
      return 'amber';
    default:
      return 'neutral';
  }
}

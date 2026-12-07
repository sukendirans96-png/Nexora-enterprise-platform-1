import React from 'react';
import { cn } from '../../utils';

interface NexoraLogoProps {
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const NexoraLogo: React.FC<NexoraLogoProps> = ({
  showText = true,
  size = 'md',
  className,
}) => {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-11 w-11' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className={cn(iconSize, 'shrink-0 drop-shadow-[0_0_12px_rgba(80,70,229,0.45)]')}
        aria-hidden="true"
      >
        <path
          d="M32 6L56 20V44L32 58L8 44V20L32 6Z"
          fill="#1E1B4B"
          stroke="#8B7CF6"
          strokeWidth="2"
        />
        <path d="M32 6L56 20L32 34L8 20L32 6Z" fill="#5046E5" fillOpacity="0.92" />
        <path d="M32 34L56 20V44L32 58V34Z" fill="#2078CF" fillOpacity="0.85" />
        <path
          d="M22 25V40M22 25L42 40M42 25V40"
          stroke="#F5F7FF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className={cn('font-bold tracking-tight text-nexora-text-primary', textSize)}>
            NEXORA
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#8B7CF6]">
            Enterprise
          </span>
        </div>
      )}
    </div>
  );
};

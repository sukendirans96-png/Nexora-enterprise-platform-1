import React from 'react';
import { cn } from '../../utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ children, className, hover = false, onClick }) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        'nexora-card-depth rounded-2xl p-5 transition-all duration-200',
        hover && 'cursor-pointer hover:-translate-y-0.5 hover:border-[#8B7CF6]/40 hover:shadow-nexora-glow',
        className
      )}
    >
      {children}
    </div>
  );
};

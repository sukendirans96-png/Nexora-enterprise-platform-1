import React from 'react';
import { cn } from '../../utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({ label, error, className, id, ...props }) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-nexora-text-secondary">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'h-10 w-full rounded-xl border border-nexora-border bg-nexora-elevated px-3.5 text-sm text-nexora-text-primary placeholder:text-nexora-text-muted focus:border-[#8B7CF6] focus:outline-none focus:ring-2 focus:ring-[#5046E5]/30',
          error && 'border-[#EF4444]',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-[#EF4444]">{error}</p>}
    </div>
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea: React.FC<TextareaProps> = ({ label, error, className, id, ...props }) => {
  const areaId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={areaId} className="block text-xs font-medium text-nexora-text-secondary">
          {label}
        </label>
      )}
      <textarea
        id={areaId}
        className={cn(
          'w-full rounded-xl border border-nexora-border bg-nexora-elevated px-3.5 py-2.5 text-sm text-nexora-text-primary placeholder:text-nexora-text-muted focus:border-[#8B7CF6] focus:outline-none focus:ring-2 focus:ring-[#5046E5]/30',
          error && 'border-[#EF4444]',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-[#EF4444]">{error}</p>}
    </div>
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: Array<{ label: string; value: string }>;
}

export const Select: React.FC<SelectProps> = ({ label, options, className, id, ...props }) => {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-medium text-nexora-text-secondary">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          'h-10 w-full rounded-xl border border-nexora-border bg-nexora-elevated px-3 text-sm text-nexora-text-primary focus:border-[#8B7CF6] focus:outline-none focus:ring-2 focus:ring-[#5046E5]/30',
          className
        )}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
};

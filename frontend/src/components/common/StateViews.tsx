import React from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => (
  <div className="nexora-card-depth flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
    <div className="mb-3 rounded-2xl bg-[#5046E5]/15 p-3.5 text-[#8B7CF6]">{icon}</div>
    <h3 className="text-base font-semibold text-nexora-text-primary">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-nexora-text-muted">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="space-y-3 animate-pulse">
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="h-16 w-full rounded-2xl border border-nexora-border bg-nexora-surface/70"
      />
    ))}
  </div>
);

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({ page, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-4">
      <span className="text-xs text-nexora-text-muted">
        Page {page} of {totalPages}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
};

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-nexora-midnight p-6">
          <div className="nexora-card-depth max-w-md rounded-2xl p-8 text-center">
            <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-[#EF4444]" />
            <h1 className="text-lg font-semibold text-nexora-text-primary">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-nexora-text-muted">{this.state.message}</p>
            <Button className="mt-5" onClick={() => window.location.reload()}>
              Reload Application
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

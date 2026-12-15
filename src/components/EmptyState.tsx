import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  message: string;
  action?: ReactNode;
}

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <div className="panel flat">
      <div className="empty">
        <b>{title}</b>
        <p>{message}</p>
        {action}
      </div>
    </div>
  );
}

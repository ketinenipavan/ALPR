import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';

interface StatusBadgeProps {
  status?: string | null;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = String(status || '').toLowerCase();

  if (
    normalized === 'recognized' ||
    normalized === 'online' ||
    normalized === 'active' ||
    normalized === 'authorized' ||
    normalized === 'completed' ||
    normalized === 'healthy'
  ) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
        style={{
          backgroundColor: 'var(--status-auth-bg)',
          border: '1px solid var(--status-auth-border)',
          color: 'var(--status-auth-text)',
        }}
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        {status}
      </span>
    );
  }

  if (
    normalized === 'failed' ||
    normalized === 'inactive' ||
    normalized === 'deactivated' ||
    normalized === 'flagged' ||
    normalized === 'error' ||
    normalized === 'unavailable'
  ) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
        style={{
          backgroundColor: 'var(--status-alert-bg)',
          border: '1px solid var(--status-alert-border)',
          color: 'var(--status-alert-text)',
        }}
      >
        <XCircle className="h-3.5 w-3.5 shrink-0" />
        {status || 'Failed'}
      </span>
    );
  }

  if (normalized === 'checking' || normalized === 'processing' || normalized === 'analyzing') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
        style={{
          backgroundColor: 'var(--accent-soft)',
          border: '1px solid var(--accent-border)',
          color: 'var(--accent-primary)',
        }}
      >
        <Clock className="h-3.5 w-3.5 shrink-0 animate-spin" />
        {status}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{
        backgroundColor: 'var(--status-warn-bg)',
        border: '1px solid var(--status-warn-border)',
        color: 'var(--status-warn-text)',
      }}
    >
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      {status || 'Pending'}
    </span>
  );
}

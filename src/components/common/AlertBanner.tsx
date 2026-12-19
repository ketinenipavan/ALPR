import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, type LucideIcon } from 'lucide-react';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

interface VariantConfig {
  bg: string;
  border: string;
  color: string;
  iconColor: string;
  Icon: LucideIcon;
}

const VARIANT_STYLES: Record<AlertVariant, VariantConfig> = {
  info: {
    bg: 'var(--accent-soft)',
    border: 'var(--accent-border)',
    color: 'var(--text-primary)',
    iconColor: 'var(--accent-primary)',
    Icon: Info,
  },
  success: {
    bg: 'var(--status-auth-bg)',
    border: 'var(--status-auth-border)',
    color: 'var(--status-auth-text)',
    iconColor: 'var(--status-auth-text)',
    Icon: CheckCircle2,
  },
  warning: {
    bg: 'var(--status-warn-bg)',
    border: 'var(--status-warn-border)',
    color: 'var(--status-warn-text)',
    iconColor: 'var(--status-warn-text)',
    Icon: AlertTriangle,
  },
  error: {
    bg: 'var(--status-alert-bg)',
    border: 'var(--status-alert-border)',
    color: 'var(--status-alert-text)',
    iconColor: 'var(--status-alert-text)',
    Icon: AlertCircle,
  },
};

interface AlertBannerProps {
  variant?: AlertVariant;
  title?: string;
  message?: string;
  action?: ReactNode;
  className?: string;
}

export default function AlertBanner({
  variant = 'info',
  title,
  message,
  action,
  className = '',
}: AlertBannerProps) {
  const cfg = VARIANT_STYLES[variant] || VARIANT_STYLES.info;
  const Icon = cfg.Icon;

  return (
    <div
      className={`flex flex-wrap items-start justify-between gap-3 rounded-xl px-4 py-3 text-xs ${className}`}
      style={{
        backgroundColor: cfg.bg,
        border: `1px solid ${cfg.border}`,
        color: cfg.color,
      }}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: cfg.iconColor }} />
        <div className="min-w-0">
          {title && <p className="font-semibold text-[var(--text-primary)]">{title}</p>}
          {message && (
            <p className={title ? 'mt-0.5 leading-relaxed opacity-95' : 'leading-relaxed'}>
              {message}
            </p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

import type { CSSProperties } from 'react';
import { TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react';

export type StatCardAccent = 'olive' | 'forest' | 'amber' | 'red' | 'auth' | 'alert' | 'warn';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  trend?: string;
  trendDirection?: 'up' | 'down' | 'neutral';
  accent?: StatCardAccent;
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendDirection = 'up',
  accent = 'olive',
}: StatCardProps) {
  const iconBoxStyle: CSSProperties =
    accent === 'forest' || accent === 'auth'
      ? {
          backgroundColor: 'var(--status-auth-bg)',
          borderColor: 'var(--status-auth-border)',
          color: 'var(--status-auth-text)',
        }
      : accent === 'red' || accent === 'alert'
      ? {
          backgroundColor: 'var(--status-alert-bg)',
          borderColor: 'var(--status-alert-border)',
          color: 'var(--status-alert-text)',
        }
      : accent === 'amber' || accent === 'warn'
      ? {
          backgroundColor: 'var(--status-warn-bg)',
          borderColor: 'var(--status-warn-border)',
          color: 'var(--status-warn-text)',
        }
      : {
          backgroundColor: 'var(--accent-soft)',
          borderColor: 'var(--accent-border)',
          color: 'var(--accent-primary)',
        };

  return (
    <div className="surface-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
            {title}
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
            style={iconBoxStyle}
          >
            <Icon className="h-4.5 w-4.5" />
          </div>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
          {trend ? (
            <span
              className="inline-flex items-center gap-1 font-medium"
              style={{
                color:
                  trendDirection === 'up'
                    ? 'var(--status-auth-text)'
                    : trendDirection === 'down'
                    ? 'var(--status-alert-text)'
                    : 'var(--text-secondary)',
              }}
            >
              {trendDirection === 'up' && <TrendingUp className="h-3.5 w-3.5" />}
              {trendDirection === 'down' && <TrendingDown className="h-3.5 w-3.5" />}
              {trend}
            </span>
          ) : (
            <span />
          )}
          {subtitle && <span className="truncate text-[var(--text-secondary)]">{subtitle}</span>}
        </div>
      )}
    </div>
  );
}

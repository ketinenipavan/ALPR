interface AlprLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'icon' | 'full';
  subtitle?: string;
  inverted?: boolean;
  className?: string;
}

const ICON_SIZES = {
  sm: 36,
  md: 42,
  lg: 50,
};

export default function AlprLogo({
  size = 'md',
  variant = 'icon',
  subtitle,
  inverted = false,
  className = '',
}: AlprLogoProps) {
  const px = ICON_SIZES[size];

  const mark = (
    <svg
      width={px}
      height={px}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="48" height="48" rx="10" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="2" />
      <path
        d="M9 17V12.5C9 11.12 10.12 10 11.5 10H16"
        stroke="#D97706"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M39 17V12.5C39 11.12 37.88 10 36.5 10H32"
        stroke="#D97706"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M9 31V35.5C9 36.88 10.12 38 11.5 38H16"
        stroke="#D97706"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M39 31V35.5C39 36.88 37.88 38 36.5 38H32"
        stroke="#D97706"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <rect x="11" y="16" width="26" height="16" rx="3" fill="#FACC15" stroke="#18181B" strokeWidth="1.8" />
      <rect x="11" y="16" width="4.5" height="16" rx="1.5" fill="#18181B" />
      <rect x="18.5" y="21.5" width="3" height="5" rx="0.8" fill="#18181B" />
      <rect x="23" y="21.5" width="3" height="5" rx="0.8" fill="#18181B" />
      <rect x="27.5" y="21.5" width="3" height="5" rx="0.8" fill="#18181B" />
      <rect x="32" y="21.5" width="2.4" height="5" rx="0.8" fill="#18181B" />
    </svg>
  );

  if (variant === 'icon') {
    return mark;
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {mark}
      <div className="min-w-0">
        <span
          className="block truncate font-bold tracking-tight"
          style={{
            fontSize: size === 'lg' ? '1.35rem' : size === 'md' ? '1.05rem' : '0.9rem',
            color: inverted ? 'var(--text-sidebar)' : 'var(--text-primary)',
          }}
        >
          ALPR <span style={{ color: '#CA8A04' }}>Vision</span>
        </span>
        {subtitle && (
          <p
            className="truncate text-xs"
            style={{
              color: inverted ? 'var(--text-sidebar-muted)' : 'var(--text-secondary)',
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

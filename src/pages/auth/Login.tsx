import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Shield,
  UserCheck,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { loadRememberedIdentifiers } from '../../services/authService';
import { ROLE_DEFAULT_ROUTES } from '../../routes/routeConfig';
import { validateLoginFields } from '../../utils/validators';
import type { UserRole } from '../../types/alpr';

function AlprOpticalEmblem() {
  return (
    <svg
      width="176"
      height="64"
      viewBox="0 0 176 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1" y="1" width="174" height="62" rx="10" fill="#F7F6F2" stroke="#E7E6E0" />
      <path d="M12 20V12H22" stroke="#78845A" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M164 20V12H154" stroke="#78845A" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M12 44V52H22" stroke="#78845A" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M164 44V52H154" stroke="#78845A" strokeWidth="1.75" strokeLinecap="round" />
      <rect x="34" y="18" width="108" height="28" rx="6" fill="#FFFFFF" stroke="#252824" strokeWidth="1.5" />
      <rect x="34" y="18" width="12" height="28" rx="4" fill="#405A45" />
      <rect x="52" y="27" width="16" height="10" rx="2" fill="#252824" fillOpacity="0.85" />
      <rect x="72" y="27" width="16" height="10" rx="2" fill="#252824" fillOpacity="0.85" />
      <rect x="92" y="27" width="18" height="10" rx="2" fill="#78845A" />
      <rect x="114" y="27" width="20" height="10" rx="2" fill="#252824" fillOpacity="0.85" />
      <line x1="22" y1="32" x2="154" y2="32" stroke="#78845A" strokeOpacity="0.35" strokeDasharray="3 3" />
    </svg>
  );
}

interface LoginPortalCardProps {
  role: UserRole;
  title: string;
  subtitle: string;
  badgeText: string;
  idLabel: string;
  idPlaceholder: string;
  accentColor: string;
  headerBg: string;
  headerTextColor: string;
  borderColor: string;
  Icon: LucideIcon;
  initialIdentifier: string;
  onSuccess: (role: UserRole) => void;
}

function LoginPortalCard({
  role,
  title,
  subtitle,
  badgeText,
  idLabel,
  idPlaceholder,
  accentColor,
  headerBg,
  headerTextColor,
  borderColor,
  Icon,
  initialIdentifier,
  onSuccess,
}: LoginPortalCardProps) {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState(initialIdentifier || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(Boolean(initialIdentifier));
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<'identifier' | 'password', string>>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const validation = validateLoginFields({
      identifier,
      password,
      roleLabel: role === 'management' ? 'Management' : 'Operator',
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const result = await login({
        identifier,
        password,
        role,
        rememberMe,
      });

      if (!result.ok || !result.session?.role) {
        setSubmitError(result.error || 'Authentication failed. Check your credentials.');
        return;
      }

      onSuccess(result.session.role);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby={`${role}-login-heading`}
      className="surface-card flex flex-col overflow-hidden"
      style={{ borderTop: `3px solid ${accentColor}` }}
    >
      <div
        className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-6 py-4"
        style={{ backgroundColor: headerBg }}
      >
        <div className="flex items-start gap-3">
          <div
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: accentColor, color: '#FFFFFF' }}
          >
            <Icon className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2
              id={`${role}-login-heading`}
              className="text-base font-semibold"
              style={{ color: headerTextColor }}
            >
              {title}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>
          </div>
        </div>

        <span
          className="shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: `1px solid ${borderColor}`,
            color: accentColor,
          }}
        >
          {badgeText}
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col justify-between p-6">
        <div className="space-y-4">
          <div>
            <label
              htmlFor={`${role}-identifier`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
            >
              {idLabel}
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id={`${role}-identifier`}
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (fieldErrors.identifier) {
                    setFieldErrors((prev) => ({ ...prev, identifier: '' }));
                  }
                }}
                placeholder={idPlaceholder}
                className="control-input w-full py-2.5 pr-3 pl-9 text-sm"
                aria-invalid={Boolean(fieldErrors.identifier)}
              />
            </div>
            {fieldErrors.identifier && (
              <p className="mt-1 text-xs" style={{ color: 'var(--status-alert-text)' }}>
                {fieldErrors.identifier}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${role}-password`}
              className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id={`${role}-password`}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                  }
                }}
                placeholder="Enter your password"
                className="control-input w-full py-2.5 pr-10 pl-9 text-sm"
                aria-invalid={Boolean(fieldErrors.password)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs" style={{ color: 'var(--status-alert-text)' }}>
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-3.5 w-3.5 rounded"
              />
              <span>Remember me on this workstation</span>
            </label>
          </div>

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: 'var(--status-alert-bg)',
                border: '1px solid var(--status-alert-border)',
                color: 'var(--status-alert-text)',
              }}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}
        </div>

        <div className="mt-6">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-60"
            style={{ backgroundColor: accentColor }}
          >
            {isSubmitting
              ? 'Verifying Credentials...'
              : role === 'operator'
              ? 'Sign In to Operator Portal'
              : 'Sign In to Management Portal'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const remembered = loadRememberedIdentifiers();

  if (session.authenticated && session.role) {
    return <Navigate to={ROLE_DEFAULT_ROUTES[session.role] || '/operator/dashboard'} replace />;
  }

  const handleLoginSuccess = (role: UserRole) => {
    navigate(ROLE_DEFAULT_ROUTES[role] || '/operator/dashboard', { replace: true });
  };

  return (
    <div
      className="flex min-h-screen flex-col justify-center px-4 py-8 sm:px-6 lg:px-8"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <header className="surface-card flex flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-4">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: '#252824', color: '#F7F6F2' }}
            >
              <Camera className="h-5.5 w-5.5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-xl">
                ALPR Vision
              </h1>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Automatic License Plate Recognition · Operator &amp; Management Access
              </p>
            </div>
          </div>

          <div className="hidden sm:block">
            <AlprOpticalEmblem />
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <LoginPortalCard
            role="operator"
            title="Operator Login"
            subtitle="Plate detection, media upload, vehicle entry logging & history"
            badgeText="Field Ops"
            idLabel="Operator ID / Username"
            idPlaceholder="e.g. OP-2048 or arjun.mehta"
            accentColor="var(--accent-primary)"
            headerBg="var(--accent-soft)"
            headerTextColor="var(--text-primary)"
            borderColor="var(--accent-border)"
            Icon={UserCheck}
            initialIdentifier={remembered.operator}
            onSuccess={handleLoginSuccess}
          />

          <LoginPortalCard
            role="management"
            title="Management Login"
            subtitle="Analytics, vehicle records, operator accounts & system configuration"
            badgeText="Admin"
            idLabel="Management ID / Username"
            idPlaceholder="e.g. MGR-1001 or admin.ops"
            accentColor="var(--accent-secondary)"
            headerBg="var(--accent-secondary-soft)"
            headerTextColor="var(--text-primary)"
            borderColor="var(--accent-secondary-border)"
            Icon={Shield}
            initialIdentifier={remembered.management}
            onSuccess={handleLoginSuccess}
          />
        </div>
      </div>
    </div>
  );
}

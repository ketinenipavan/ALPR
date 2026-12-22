import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
} from 'lucide-react';
import AlprLogo from '../../components/common/AlprLogo';
import { useAuth } from '../../context/AuthContext';
import { loadRememberedIdentifier } from '../../services/authService';
import { ROLE_DEFAULT_ROUTES } from '../../routes/routeConfig';
import { validateLoginFields } from '../../utils/validators';

export default function Login() {
  const navigate = useNavigate();
  const { session, login } = useAuth();
  const initialIdentifier = loadRememberedIdentifier();

  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(Boolean(initialIdentifier));
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<'identifier' | 'password', string>>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (session.authenticated && session.role) {
    return <Navigate to={ROLE_DEFAULT_ROUTES[session.role] || '/operator/dashboard'} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const validation = validateLoginFields({
      identifier,
      password,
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
        rememberMe,
      });

      if (!result.ok || !result.session?.role) {
        setSubmitError(result.error || 'Authentication failed. Check your credentials.');
        return;
      }

      navigate(ROLE_DEFAULT_ROUTES[result.session.role] || '/operator/dashboard', {
        replace: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-6"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="mx-auto w-full max-w-[420px] space-y-6">
        <header className="flex flex-col items-center text-center">
          <AlprLogo
            size="lg"
            variant="full"
            subtitle="Automatic License Plate Recognition"
            className="flex-col gap-3 text-center"
          />
        </header>

        <section
          aria-labelledby="unified-login-heading"
          className="surface-card overflow-hidden"
          style={{ borderTop: '4px solid #EAB308' }}
        >
          <div className="border-b border-[var(--border-subtle)] bg-white px-7 py-5">
            <h2
              id="unified-login-heading"
              className="text-lg font-semibold tracking-tight text-[var(--text-primary)]"
            >
              Sign In
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Enter your Operator or Management credentials to continue
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-4 p-7">
            <div>
              <label
                htmlFor="login-identifier"
                className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
              >
                Username or ID
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  id="login-identifier"
                  name="alpr_identifier"
                  type="text"
                  autoComplete="off"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (fieldErrors.identifier) {
                      setFieldErrors((prev) => ({ ...prev, identifier: '' }));
                    }
                  }}
                  placeholder="e.g. Operator@alpr or Admin@alpr"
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
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  id="login-password"
                  name="alpr_password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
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

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary mt-2 w-full px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              {isSubmitting ? 'Verifying Credentials...' : 'Sign In'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

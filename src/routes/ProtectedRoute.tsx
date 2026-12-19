import type { ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_DEFAULT_ROUTES } from './routeConfig';
import type { UserRole } from '../types/alpr';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: ReactNode;
}

export default function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { session } = useAuth();
  const navigate = useNavigate();

  if (!session.authenticated || !session.role) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    const fallbackPath = ROLE_DEFAULT_ROUTES[session.role] || '/login';
    return (
      <div className="surface-card mx-auto my-10 max-w-lg p-6 text-center">
        <div
          className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border"
          style={{
            backgroundColor: 'var(--status-alert-bg)',
            borderColor: 'var(--status-alert-border)',
            color: 'var(--status-alert-text)',
          }}
        >
          <ShieldAlert className="h-5 w-5" />
        </div>
        <p
          className="mt-3 font-mono text-xs font-semibold tracking-wider uppercase"
          style={{ color: 'var(--status-alert-text)' }}
        >
          403 · Access Restricted
        </p>
        <h3 className="mt-1.5 text-base font-semibold text-[var(--text-primary)]">
          Management Authorization Required
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          Your active session is signed in with the{' '}
          <strong className="text-[var(--text-primary)]">Operator</strong> role. Management analytics, operator administration, and system security configuration are restricted to Management users.
        </p>
        <button
          type="button"
          onClick={() => navigate(fallbackPath, { replace: true })}
          className="btn-primary mt-5 px-4 py-2 text-xs font-semibold"
        >
          Return to Operator Dashboard
        </button>
      </div>
    );
  }

  return <>{children}</>;
}

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { INITIAL_OPERATORS } from '../data/demoData';
import {
  authenticateUser,
  loadPersistedAuthSession,
  logoutSession,
  persistAuthSession,
  refreshAuthSession,
  updatePasswordService,
} from '../services/authService';
import type {
  AuthResult,
  AuthSession,
  AuthUser,
  LoginPayload,
  ManagementProfile,
  OperatorAccount,
} from '../types/alpr';

export interface AuthContextValue {
  session: AuthSession;
  isInitializing: boolean;
  login: (payload: LoginPayload) => Promise<AuthResult>;
  logout: () => Promise<void>;
  updateSessionUser: (patch: Partial<AuthUser>) => void;
  setAssignedGate: (gateId: string) => void;
  changePassword: (params: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; mode?: 'backend' | 'local'; message?: string; error?: string }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const OPERATORS_STORAGE_KEY = 'alpr_vision_operators_v2';
export const SETTINGS_STORAGE_KEY = 'alpr_vision_settings_v1';

function readOperatorsSnapshot(): OperatorAccount[] {
  try {
    const raw = localStorage.getItem(OPERATORS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as OperatorAccount[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback to initial operators
  }
  return INITIAL_OPERATORS;
}

function readManagementProfileSnapshot(): ManagementProfile | null {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { managementProfile?: ManagementProfile };
      return parsed?.managementProfile || null;
    }
  } catch {
    // ignore
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession>(loadPersistedAuthSession);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    async function verifyOnBoot() {
      const refreshed = await refreshAuthSession();
      if (active) {
        setSession(refreshed);
        setIsInitializing(false);
      }
    }
    verifyOnBoot();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ identifier, password, role, rememberMe }: LoginPayload) => {
    const result = await authenticateUser({
      identifier,
      password,
      expectedRole: role,
      rememberMe,
      operatorsDirectory: readOperatorsSnapshot(),
      managementProfile: readManagementProfileSnapshot(),
    });

    if (result.ok && result.session) {
      setSession({ ...result.session, rememberMe: Boolean(rememberMe) });
    }
    return result;
  }, []);

  const logout = useCallback(async () => {
    await logoutSession();
    setSession({
      authenticated: false,
      role: null,
      user: null,
      token: null,
      authMode: null,
      rememberMe: false,
      assignedGate: 'GATE-01',
    });
  }, []);

  const updateSessionUser = useCallback((patch: Partial<AuthUser>) => {
    setSession((prev) => {
      if (!prev.authenticated || !prev.user) return prev;
      const next: AuthSession = {
        ...prev,
        user: { ...prev.user, ...patch },
      };
      persistAuthSession(next, prev.rememberMe);
      return next;
    });
  }, []);

  const setAssignedGate = useCallback((gateId: string) => {
    setSession((prev) => {
      if (!prev.authenticated) return prev;
      const next: AuthSession = { ...prev, assignedGate: gateId };
      persistAuthSession(next, prev.rememberMe);
      return next;
    });
  }, []);

  const changePassword = useCallback(
    async ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) => {
      if (!session.authenticated || !session.user) {
        return { ok: false, error: 'You must be signed in to change your password.' };
      }
      return updatePasswordService({
        userId: session.user.id,
        currentPassword,
        newPassword,
        authMode: session.authMode,
      });
    },
    [session]
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        isInitializing,
        login,
        logout,
        updateSessionUser,
        setAssignedGate,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

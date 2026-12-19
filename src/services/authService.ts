import {
  changePasswordApi,
  fetchCurrentUserApi,
  loginApi,
  logoutApi,
  normalizeApiError,
  registerAuthTokenProvider,
} from './api';
import type {
  AuthResult,
  AuthSession,
  ManagementProfile,
  OperatorAccount,
  UserRole,
} from '../types/alpr';

const SESSION_KEY = 'alpr_vision_session_v1';
const REMEMBER_PREF_KEY = 'alpr_vision_remember_ids_v1';
const LOCAL_PASSWORDS_KEY = 'alpr_vision_local_pass_overrides_v1';

export const IS_DEV_AUTH_ALLOWED =
  import.meta.env.DEV || import.meta.env.VITE_APP_ENV === 'development';

function getStoredLocalPasswords(): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(LOCAL_PASSWORDS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveLocalPasswordOverride(userId: string, newPass: string): void {
  try {
    const map = getStoredLocalPasswords();
    map[userId.toUpperCase()] = newPass;
    sessionStorage.setItem(LOCAL_PASSWORDS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage failures
  }
}

export function loadPersistedAuthSession(): AuthSession {
  try {
    const localRaw = localStorage.getItem(SESSION_KEY);
    if (localRaw) {
      const parsed = JSON.parse(localRaw) as AuthSession;
      if (parsed?.authenticated && (parsed.role === 'operator' || parsed.role === 'management')) {
        return { ...parsed, rememberMe: true };
      }
    }
    const sessRaw = sessionStorage.getItem(SESSION_KEY);
    if (sessRaw) {
      const parsed = JSON.parse(sessRaw) as AuthSession;
      if (parsed?.authenticated && (parsed.role === 'operator' || parsed.role === 'management')) {
        return { ...parsed, rememberMe: false };
      }
    }
  } catch {
    // ignore invalid storage payload
  }
  return {
    authenticated: false,
    role: null,
    user: null,
    token: null,
    authMode: null,
    rememberMe: false,
    assignedGate: 'GATE-01',
  };
}

export function persistAuthSession(sessionObj: AuthSession, rememberMe = false): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (!sessionObj?.authenticated) return;

    const payload = JSON.stringify({
      ...sessionObj,
      rememberMe: Boolean(rememberMe),
    });

    if (rememberMe) {
      localStorage.setItem(SESSION_KEY, payload);
    } else {
      sessionStorage.setItem(SESSION_KEY, payload);
    }
  } catch {
    // ignore storage failures
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage failures
  }
}

export function loadRememberedIdentifiers(): Record<UserRole, string> {
  try {
    const raw = localStorage.getItem(REMEMBER_PREF_KEY);
    return raw ? (JSON.parse(raw) as Record<UserRole, string>) : { operator: '', management: '' };
  } catch {
    return { operator: '', management: '' };
  }
}

export function saveRememberedIdentifier(role: UserRole, identifier: string, remember: boolean): void {
  try {
    const current = loadRememberedIdentifiers();
    const updated = {
      ...current,
      [role]: remember ? identifier.trim() : '',
    };
    localStorage.setItem(REMEMBER_PREF_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage failures
  }
}

registerAuthTokenProvider(() => loadPersistedAuthSession().token);

export async function authenticateUser(params: {
  identifier: string;
  password: string;
  expectedRole: UserRole;
  rememberMe: boolean;
  operatorsDirectory?: OperatorAccount[];
  managementProfile?: ManagementProfile | null;
}): Promise<AuthResult> {
  const cleanId = (params.identifier || '').trim();
  const cleanPass = params.password || '';

  try {
    const data = await loginApi({
      username: cleanId,
      password: cleanPass,
      role: params.expectedRole,
    });

    const userRole: UserRole =
      data?.user?.role === 'management' || data?.user?.role === 'operator'
        ? data.user.role
        : params.expectedRole;

    if (userRole !== params.expectedRole) {
      return {
        ok: false,
        error: `Account role mismatch. Please sign in using the ${
          userRole === 'management' ? 'Management' : 'Operator'
        } Login panel.`,
      };
    }

    const sessionPayload: AuthSession = {
      authenticated: true,
      role: userRole,
      user: {
        id: data?.user?.id || cleanId,
        username: data?.user?.username || cleanId,
        name: data?.user?.name || cleanId,
        email: data?.user?.email || '',
        role: userRole,
      },
      token: data?.access_token || data?.token || null,
      authMode: 'backend',
      rememberMe: params.rememberMe,
      assignedGate: data?.user?.assignedGate || 'GATE-01',
    };

    persistAuthSession(sessionPayload, params.rememberMe);
    saveRememberedIdentifier(params.expectedRole, cleanId, params.rememberMe);
    return { ok: true, session: sessionPayload };
  } catch (err) {
    const normalized = normalizeApiError(err);

    if (!normalized.isNetworkError) {
      return {
        ok: false,
        error: normalized.message || 'Invalid credentials.',
      };
    }

    if (!IS_DEV_AUTH_ALLOWED) {
      return {
        ok: false,
        error: normalized.message,
      };
    }

    return verifyLocalWorkspaceCredentials({
      identifier: cleanId,
      password: cleanPass,
      expectedRole: params.expectedRole,
      rememberMe: params.rememberMe,
      operatorsDirectory: params.operatorsDirectory || [],
      managementProfile: params.managementProfile || null,
    });
  }
}

function verifyLocalWorkspaceCredentials(params: {
  identifier: string;
  password: string;
  expectedRole: UserRole;
  rememberMe: boolean;
  operatorsDirectory: OperatorAccount[];
  managementProfile: ManagementProfile | null;
}): AuthResult {
  const normalizedInput = params.identifier.toUpperCase();
  const overrides = getStoredLocalPasswords();

  if (params.expectedRole === 'management') {
    const mgrId = (params.managementProfile?.managementId || 'MGR-1001').toUpperCase();
    const mgrUsername = (params.managementProfile?.username || 'admin.ops').toUpperCase();
    const mgrEmail = (params.managementProfile?.email || 'kavita.rao@alpr-vision.local').toUpperCase();

    const idMatches =
      normalizedInput === mgrId ||
      normalizedInput === mgrUsername ||
      normalizedInput === mgrEmail ||
      normalizedInput === 'MGR-1001';

    if (!idMatches) {
      return {
        ok: false,
        error: 'Management ID or username not recognized.',
      };
    }

    if (overrides[mgrId] && params.password !== overrides[mgrId]) {
      return {
        ok: false,
        error: 'Invalid password for Management account.',
      };
    }

    const sessionPayload: AuthSession = {
      authenticated: true,
      role: 'management',
      user: {
        id: params.managementProfile?.managementId || 'MGR-1001',
        username: params.managementProfile?.username || 'admin.ops',
        name: params.managementProfile?.name || 'Kavita Rao',
        email: params.managementProfile?.email || 'kavita.rao@alpr-vision.local',
        role: 'management',
      },
      token: `local-session-mgmt-${Date.now()}`,
      authMode: 'local',
      rememberMe: params.rememberMe,
      assignedGate: 'GATE-01',
    };

    persistAuthSession(sessionPayload, params.rememberMe);
    saveRememberedIdentifier('management', params.identifier, params.rememberMe);
    return { ok: true, session: sessionPayload };
  }

  const matchedOp = params.operatorsDirectory.find(
    (op) =>
      op.operatorId.toUpperCase() === normalizedInput ||
      op.username.toUpperCase() === normalizedInput ||
      op.email.toUpperCase() === normalizedInput
  );

  if (!matchedOp) {
    return {
      ok: false,
      error: 'Operator ID or username not recognized.',
    };
  }

  if (matchedOp.status !== 'Active') {
    return {
      ok: false,
      error: `Account ${matchedOp.operatorId} is deactivated. Contact Management to reactivate access.`,
    };
  }

  const opKey = matchedOp.operatorId.toUpperCase();
  if (overrides[opKey] && params.password !== overrides[opKey]) {
    return {
      ok: false,
      error: 'Invalid password for Operator account.',
    };
  }

  const sessionPayload: AuthSession = {
    authenticated: true,
    role: 'operator',
    user: {
      id: matchedOp.operatorId,
      username: matchedOp.username,
      name: matchedOp.name,
      email: matchedOp.email,
      role: 'operator',
    },
    token: `local-session-op-${Date.now()}`,
    authMode: 'local',
    rememberMe: params.rememberMe,
    assignedGate: matchedOp.assignedGate || 'GATE-01',
  };

  persistAuthSession(sessionPayload, params.rememberMe);
  saveRememberedIdentifier('operator', params.identifier, params.rememberMe);
  return { ok: true, session: sessionPayload };
}

export async function refreshAuthSession(): Promise<AuthSession> {
  const current = loadPersistedAuthSession();
  if (!current.authenticated || current.authMode !== 'backend') {
    return current;
  }
  try {
    const user = await fetchCurrentUserApi();
    const updated: AuthSession = {
      ...current,
      user: current.user ? { ...current.user, ...user } : null,
    };
    persistAuthSession(updated, current.rememberMe);
    return updated;
  } catch {
    return current;
  }
}

export async function logoutSession(): Promise<void> {
  const current = loadPersistedAuthSession();
  if (current.authenticated && current.authMode === 'backend') {
    try {
      await logoutApi();
    } catch {
      // Clear client session regardless of remote logout reachability
    }
  }
  clearAuthSession();
}

export async function updatePasswordService(params: {
  userId: string;
  currentPassword: string;
  newPassword: string;
  authMode: 'backend' | 'local' | null;
}): Promise<{ ok: boolean; mode?: 'backend' | 'local'; message?: string; error?: string }> {
  if (params.authMode === 'backend') {
    try {
      await changePasswordApi({
        current_password: params.currentPassword,
        new_password: params.newPassword,
      });
      return { ok: true, mode: 'backend', message: 'Password updated on authentication server.' };
    } catch (err) {
      const normalized = normalizeApiError(err);
      return { ok: false, error: normalized.message };
    }
  }

  const overrides = getStoredLocalPasswords();
  const key = (params.userId || '').toUpperCase();
  if (overrides[key] && params.currentPassword !== overrides[key]) {
    return {
      ok: false,
      error: 'Current password is incorrect.',
    };
  }

  saveLocalPasswordOverride(key, params.newPassword);
  return {
    ok: true,
    mode: 'local',
    message: 'Password updated for the current workspace session.',
  };
}

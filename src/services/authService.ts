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

export const DEFAULT_OPERATOR_USERNAME = 'Operator@alpr';
export const DEFAULT_OPERATOR_PASSWORD = 'Operator@123';
export const DEFAULT_MANAGEMENT_USERNAME = 'Admin@alpr';
export const DEFAULT_MANAGEMENT_PASSWORD = 'Admin@123';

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

export function loadRememberedIdentifier(): string {
  try {
    const raw = localStorage.getItem(REMEMBER_PREF_KEY);
    if (!raw) return '';
    const parsed = JSON.parse(raw) as Partial<Record<UserRole | 'last', string>>;
    return parsed.last || parsed.operator || parsed.management || '';
  } catch {
    return '';
  }
}

export function loadRememberedIdentifiers(): Record<UserRole, string> {
  try {
    const raw = localStorage.getItem(REMEMBER_PREF_KEY);
    if (!raw) return { operator: '', management: '' };
    const parsed = JSON.parse(raw) as Partial<Record<UserRole, string>>;
    return {
      operator: parsed.operator || '',
      management: parsed.management || '',
    };
  } catch {
    return { operator: '', management: '' };
  }
}

export function saveRememberedIdentifier(role: UserRole, identifier: string, remember: boolean): void {
  try {
    const current = loadRememberedIdentifiers();
    const cleaned = remember ? identifier.trim() : '';
    const updated = {
      ...current,
      [role]: cleaned,
      last: cleaned,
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
  expectedRole?: UserRole;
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
      ...(params.expectedRole ? { role: params.expectedRole } : {}),
    });

    const userRole: UserRole | null =
      data?.user?.role === 'management' || data?.user?.role === 'operator'
        ? data.user.role
        : params.expectedRole || null;

    if (!userRole) {
      return {
        ok: false,
        error: 'Unable to determine account role from server response.',
      };
    }

    if (params.expectedRole && userRole !== params.expectedRole) {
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
    saveRememberedIdentifier(userRole, cleanId, params.rememberMe);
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
  expectedRole?: UserRole;
  rememberMe: boolean;
  operatorsDirectory: OperatorAccount[];
  managementProfile: ManagementProfile | null;
}): AuthResult {
  const normalizedInput = params.identifier.toUpperCase();
  const overrides = getStoredLocalPasswords();

  const mgrId = (params.managementProfile?.managementId || 'MGR-1001').toUpperCase();
  const mgrUsername = (params.managementProfile?.username || DEFAULT_MANAGEMENT_USERNAME).toUpperCase();
  const mgrEmail = (params.managementProfile?.email || 'kavita.rao@alpr-vision.com').toUpperCase();

  const matchesManagement =
    normalizedInput === mgrId ||
    normalizedInput === mgrUsername ||
    normalizedInput === mgrEmail ||
    normalizedInput === DEFAULT_MANAGEMENT_USERNAME.toUpperCase() ||
    normalizedInput === 'MGR-1001';

  const NAMED_OPERATOR_FALLBACKS: OperatorAccount[] = [
    {
      id: 'OP-3001',
      operatorId: 'OP-3001',
      username: 'roshan@alpr',
      name: 'Roshan',
      email: 'roshan@alpr-vision.com',
      contact: '+91-98000-03001',
      assignedGate: 'GATE-01',
      status: 'Active',
      createdAt: '2026-12-01',
      lastActive: '',
      totalDetections: 0,
      recognizedCount: 0,
      avgConfidence: 0,
    },
    {
      id: 'OP-3002',
      operatorId: 'OP-3002',
      username: 'pavan@alpr',
      name: 'Pavan',
      email: 'pavan@alpr-vision.com',
      contact: '+91-98000-03002',
      assignedGate: 'GATE-02',
      status: 'Active',
      createdAt: '2026-12-01',
      lastActive: '',
      totalDetections: 0,
      recognizedCount: 0,
      avgConfidence: 0,
    },
    {
      id: 'OP-3003',
      operatorId: 'OP-3003',
      username: 'ismail@alpr',
      name: 'Ismail',
      email: 'ismail@alpr-vision.com',
      contact: '+91-98000-03003',
      assignedGate: 'GATE-03',
      status: 'Active',
      createdAt: '2026-12-01',
      lastActive: '',
      totalDetections: 0,
      recognizedCount: 0,
      avgConfidence: 0,
    },
    {
      id: 'OP-3004',
      operatorId: 'OP-3004',
      username: 'bhavani@alpr',
      name: 'Bhavani',
      email: 'bhavani@alpr-vision.com',
      contact: '+91-98000-03004',
      assignedGate: 'GATE-04',
      status: 'Active',
      createdAt: '2026-12-01',
      lastActive: '',
      totalDetections: 0,
      recognizedCount: 0,
      avgConfidence: 0,
    },
  ];

  const matchedOp =
    params.operatorsDirectory.find(
      (op) =>
        op.operatorId.toUpperCase() === normalizedInput ||
        op.username.toUpperCase() === normalizedInput ||
        op.email.toUpperCase() === normalizedInput
    ) ||
    NAMED_OPERATOR_FALLBACKS.find(
      (op) =>
        op.operatorId.toUpperCase() === normalizedInput ||
        op.username.toUpperCase() === normalizedInput ||
        op.email.toUpperCase() === normalizedInput
    ) ||
    (normalizedInput === DEFAULT_OPERATOR_USERNAME.toUpperCase()
      ? params.operatorsDirectory.find((op) => op.status === 'Active')
      : undefined);

  const tryManagement = () => {
    const expectedPassword = overrides[mgrId] || DEFAULT_MANAGEMENT_PASSWORD;
    if (params.password !== expectedPassword) {
      return {
        ok: false,
        error: 'Invalid password for Management account.',
      } as AuthResult;
    }

    const sessionPayload: AuthSession = {
      authenticated: true,
      role: 'management',
      user: {
        id: params.managementProfile?.managementId || 'MGR-1001',
        username: params.managementProfile?.username || DEFAULT_MANAGEMENT_USERNAME,
        name: params.managementProfile?.name || 'Kavita Rao',
        email: params.managementProfile?.email || 'kavita.rao@alpr-vision.com',
        role: 'management',
      },
      token: `local-session-mgmt-${Date.now()}`,
      authMode: 'local',
      rememberMe: params.rememberMe,
      assignedGate: 'GATE-01',
    };

    persistAuthSession(sessionPayload, params.rememberMe);
    saveRememberedIdentifier('management', params.identifier, params.rememberMe);
    return { ok: true, session: sessionPayload } as AuthResult;
  };

  const tryOperator = (op: OperatorAccount) => {
    if (op.status !== 'Active') {
      return {
        ok: false,
        error: `Account ${op.operatorId} is deactivated. Contact Management to reactivate access.`,
      } as AuthResult;
    }

    const opKey = op.operatorId.toUpperCase();
    const expectedPassword = overrides[opKey] || DEFAULT_OPERATOR_PASSWORD;
    if (params.password !== expectedPassword) {
      return {
        ok: false,
        error: 'Invalid password for Operator account.',
      } as AuthResult;
    }

    const sessionPayload: AuthSession = {
      authenticated: true,
      role: 'operator',
      user: {
        id: op.operatorId,
        username: op.username,
        name: op.name,
        email: op.email,
        role: 'operator',
      },
      token: `local-session-op-${Date.now()}`,
      authMode: 'local',
      rememberMe: params.rememberMe,
      assignedGate: op.assignedGate || 'GATE-01',
    };

    persistAuthSession(sessionPayload, params.rememberMe);
    saveRememberedIdentifier('operator', params.identifier, params.rememberMe);
    return { ok: true, session: sessionPayload } as AuthResult;
  };

  if (params.expectedRole === 'management') {
    return matchesManagement
      ? tryManagement()
      : { ok: false, error: 'Management ID or username not recognized.' };
  }

  if (params.expectedRole === 'operator') {
    return matchedOp
      ? tryOperator(matchedOp)
      : { ok: false, error: 'Operator ID or username not recognized.' };
  }

  // Unified login: route automatically by matching account credentials
  if (matchesManagement) {
    return tryManagement();
  }

  if (matchedOp) {
    return tryOperator(matchedOp);
  }

  return {
    ok: false,
    error: 'Invalid username or ID. Enter a valid Operator or Management account.',
  };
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
  const fallbackPassword = key.startsWith('MGR-')
    ? DEFAULT_MANAGEMENT_PASSWORD
    : DEFAULT_OPERATOR_PASSWORD;
  const expectedCurrentPassword = overrides[key] || fallbackPassword;
  if (params.currentPassword !== expectedCurrentPassword) {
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

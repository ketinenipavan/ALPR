import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  CheckCircle2,
  Cpu,
  Edit3,
  KeyRound,
  Lock,
  LogOut,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Search,
  Server,
  Shield,
  Sliders,
  User,
  UserCheck,
  UserX,
  Users,
  Wifi,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import AlertBanner, { type AlertVariant } from '../../components/common/AlertBanner';
import DataTable, { type TableColumn } from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import OperatorActivityModal from '../../components/operators/OperatorActivityModal';
import OperatorFormModal from '../../components/operators/OperatorFormModal';
import { useAuth } from '../../context/AuthContext';
import { THEME_PRESETS, useAppContext } from '../../context/AppContext';
import { DEFAULT_API_BASE_URL, getApiBaseUrl, setApiBaseUrl } from '../../services/api';
import { validatePasswordChange } from '../../utils/validators';
import type {
  DetectionPreferences,
  ManagementProfile,
  NotificationPreferences,
  OperatorAccount,
  OperatorFormValues,
  PasswordPolicy,
} from '../../types/alpr';

type SettingsTabId = 'profile' | 'operators' | 'system' | 'security';
type OperatorStatusFilter = 'All' | 'Active' | 'Inactive';
type NotificationKey = Extract<
  keyof NotificationPreferences,
  'failedRecognition' | 'lowConfidence' | 'operatorStatusChanges' | 'backendDisconnect'
>;
type PasswordBooleanPolicyKey = Extract<
  keyof PasswordPolicy,
  'requireUppercase' | 'requireNumber' | 'requireSpecialChar'
>;

const SETTINGS_TABS: { id: SettingsTabId; label: string; icon: LucideIcon }[] = [
  { id: 'profile', label: 'Management Profile', icon: User },
  { id: 'operators', label: 'Operator Management', icon: Users },
  { id: 'system', label: 'System Settings', icon: Sliders },
  { id: 'security', label: 'Security Settings', icon: Shield },
];

const API_CONTRACT_ENDPOINTS = [
  { method: 'POST', path: '/api/auth/login', purpose: 'Role-based authentication' },
  { method: 'POST', path: '/api/auth/logout', purpose: 'Session termination' },
  { method: 'GET', path: '/api/auth/me', purpose: 'Active user profile & role verification' },
  { method: 'POST', path: '/api/detect', purpose: 'Multipart image plate detection & OCR' },
  { method: 'POST', path: '/api/detect-video', purpose: 'Multipart video plate detection' },
  { method: 'GET', path: '/api/history', purpose: 'Retrieve detection history records' },
  { method: 'GET', path: '/api/statistics', purpose: 'Dashboard operational metrics' },
  { method: 'GET', path: '/api/vehicle/{plate_number}', purpose: 'Authorized vehicle lookup' },
  { method: 'GET', path: '/api/vehicle-entries', purpose: 'Centralized intake vehicle records' },
  { method: 'POST', path: '/api/vehicle-entries', purpose: 'Store recognized vehicle details' },
  { method: 'GET', path: '/api/operators', purpose: 'List operator accounts' },
  { method: 'POST', path: '/api/operators', purpose: 'Create operator account' },
  { method: 'PUT', path: '/api/operators/{operator_id}', purpose: 'Update operator details' },
  { method: 'DELETE', path: '/api/operators/{operator_id}', purpose: 'Deactivate operator account' },
  { method: 'GET', path: '/api/reports', purpose: 'Analytics report data' },
  { method: 'GET', path: '/api/health', purpose: 'Backend connectivity & latency check' },
];

export default function ManagementSettings() {
  const navigate = useNavigate();
  const { session, logout, changePassword } = useAuth();
  const {
    settings,
    updateSettings,
    updateManagementProfile,
    apiHealth,
    operators,
    detections,
    addOperator,
    editOperator,
    setOperatorStatus,
    triggerOperatorPasswordReset,
    addNotification,
  } = useAppContext();

  const [activeTab, setActiveTab] = useState<SettingsTabId>('profile');

  // 1. Management Profile & Password state
  const [mgrForm, setMgrForm] = useState<ManagementProfile>(settings.managementProfile);
  const [mgrSaved, setMgrSaved] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState<
    Partial<Record<'currentPassword' | 'newPassword' | 'confirmPassword', string>>
  >({});
  const [passwordFeedback, setPasswordFeedback] = useState<{
    variant: AlertVariant;
    message: string;
  } | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // 2. Operator Management state
  const [opSearch, setOpSearch] = useState('');
  const [opStatusFilter, setOpStatusFilter] = useState<OperatorStatusFilter>('All');
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingOperator, setEditingOperator] = useState<OperatorAccount | null>(null);
  const [activityOperator, setActivityOperator] = useState<OperatorAccount | null>(null);
  const [resetModalTarget, setResetModalTarget] = useState<OperatorAccount | null>(null);
  const [resetResult, setResetResult] = useState<{
    ok: boolean;
    message?: string;
    error?: string;
  } | null>(null);

  // 3. System Settings state
  const [apiUrlInput, setApiUrlInput] = useState(getApiBaseUrl());

  const filteredOperators = useMemo(() => {
    const q = opSearch.trim().toLowerCase();
    return operators.filter((op) => {
      const matchesSearch =
        !q ||
        op.operatorId.toLowerCase().includes(q) ||
        op.name.toLowerCase().includes(q) ||
        op.email.toLowerCase().includes(q) ||
        (op.username || '').toLowerCase().includes(q);
      const matchesStatus = opStatusFilter === 'All' || op.status === opStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [operators, opSearch, opStatusFilter]);

  const handleSaveMgrProfile = (e: FormEvent) => {
    e.preventDefault();
    updateManagementProfile(mgrForm);
    addNotification({
      title: 'Management Profile Updated',
      message: `Saved profile settings for ${mgrForm.managementId}.`,
      type: 'success',
    });
    setMgrSaved(true);
    setTimeout(() => setMgrSaved(false), 2500);
  };

  const handleMgrPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    const check = validatePasswordChange(passwordForm, settings.security?.passwordPolicy);
    if (!check.valid) {
      setPasswordErrors(check.errors);
      return;
    }

    setPasswordErrors({});
    setIsUpdatingPassword(true);
    const res = await changePassword({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });
    setIsUpdatingPassword(false);

    if (!res.ok) {
      setPasswordFeedback({
        variant: 'error',
        message: res.error || 'Unable to update password.',
      });
      return;
    }

    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setPasswordFeedback({
      variant: 'success',
      message: res.message || 'Password updated successfully.',
    });
  };

  const handleOperatorFormSubmit = async (form: OperatorFormValues) => {
    if (editingOperator) {
      return editOperator(editingOperator.operatorId, {
        username: form.username.trim().toLowerCase(),
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        contact: (form.contact || '').trim(),
        assignedGate: form.assignedGate,
        status: form.status,
      });
    }
    return addOperator(form);
  };

  const handleConfirmPasswordReset = async () => {
    if (!resetModalTarget) return;
    const res = await triggerOperatorPasswordReset(resetModalTarget.operatorId);
    setResetResult(res);
  };

  const handleNotifToggle = (key: NotificationKey) => {
    updateSettings((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: !prev.notifications[key],
      },
    }));
  };

  const handleDetectionPrefChange = <K extends keyof DetectionPreferences>(
    key: K,
    value: DetectionPreferences[K]
  ) => {
    updateSettings((prev) => ({
      ...prev,
      detectionPreferences: {
        ...prev.detectionPreferences,
        [key]: value,
      },
    }));
  };

  const handlePolicyChange = <K extends keyof PasswordPolicy>(
    key: K,
    value: PasswordPolicy[K]
  ) => {
    updateSettings((prev) => ({
      ...prev,
      security: {
        ...prev.security,
        passwordPolicy: {
          ...prev.security.passwordPolicy,
          [key]: value,
        },
      },
    }));
  };

  const operatorColumns: TableColumn<OperatorAccount>[] = [
    {
      key: 'operatorId',
      label: 'Operator ID',
      render: (row) => (
        <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
          {row.operatorId}
        </span>
      ),
    },
    {
      key: 'name',
      label: 'Operator Name',
      render: (row) => (
        <div>
          <p className="text-xs font-semibold text-[var(--text-primary)]">{row.name}</p>
          <p className="text-[11px] text-[var(--text-secondary)]">@{row.username}</p>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email & Contact',
      render: (row) => (
        <div className="text-xs">
          <p className="text-[var(--text-primary)]">{row.email}</p>
          <p className="font-mono text-[11px] text-[var(--text-secondary)]">
            {row.contact || 'No phone listed'}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'createdAt',
      label: 'Created Date',
      render: (row) => (
        <span className="font-mono text-xs text-[var(--text-secondary)]">{row.createdAt}</span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActivityOperator(row)}
            className="btn-outline inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium"
            title="View operator activity"
          >
            <Activity className="h-3 w-3" />
            Activity
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingOperator(row);
              setFormModalOpen(true);
            }}
            className="btn-outline inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium"
            title="Edit operator details"
          >
            <Edit3 className="h-3 w-3" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => {
              setResetResult(null);
              setResetModalTarget(row);
            }}
            className="btn-outline inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium"
            title="Reset operator password via backend"
          >
            <KeyRound className="h-3 w-3" />
            Reset Pass
          </button>
          <button
            type="button"
            onClick={() =>
              setOperatorStatus(row.operatorId, row.status === 'Active' ? 'Inactive' : 'Active')
            }
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition"
            style={
              row.status === 'Active'
                ? {
                    backgroundColor: 'var(--status-alert-bg)',
                    border: '1px solid var(--status-alert-border)',
                    color: 'var(--status-alert-text)',
                  }
                : {
                    backgroundColor: 'var(--status-auth-bg)',
                    border: '1px solid var(--status-auth-border)',
                    color: 'var(--status-auth-text)',
                  }
            }
          >
            {row.status === 'Active' ? (
              <>
                <UserX className="h-3 w-3" />
                Deactivate
              </>
            ) : (
              <>
                <UserCheck className="h-3 w-3" />
                Activate
              </>
            )}
          </button>
        </div>
      ),
    },
  ];

  const notificationItems: { key: NotificationKey; label: string; desc: string }[] = [
    {
      key: 'failedRecognition',
      label: 'Failed Recognition Alerts',
      desc: 'Notify when OCR cannot extract a license plate',
    },
    {
      key: 'lowConfidence',
      label: 'Low-Confidence Alerts',
      desc: 'Notify when recognition falls below confidence threshold',
    },
    {
      key: 'operatorStatusChanges',
      label: 'Operator Account Changes',
      desc: 'Log notifications when operator accounts are created or modified',
    },
    {
      key: 'backendDisconnect',
      label: 'Backend Disconnect Warnings',
      desc: 'Warn when Python API server stops responding to /api/health',
    },
  ];

  const passwordRules: { key: PasswordBooleanPolicyKey; label: string }[] = [
    { key: 'requireUppercase', label: 'Require Uppercase Character (A–Z)' },
    { key: 'requireNumber', label: 'Require Numeric Digit (0–9)' },
    { key: 'requireSpecialChar', label: 'Require Special Character (!@#...)' },
  ];

  return (
    <div className="space-y-6">
      {/* Section Tabs */}
      <div className="surface-card flex flex-wrap gap-2 p-3">
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition"
              style={
                active
                  ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-fg)' }
                  : {
                      backgroundColor: 'var(--bg-inset)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. MANAGEMENT PROFILE */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <form onSubmit={handleSaveMgrProfile} className="surface-card space-y-4 p-5">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Management Profile
                </h3>
              </div>
              {mgrSaved && (
                <span
                  className="inline-flex items-center gap-1 text-xs font-medium"
                  style={{ color: 'var(--status-auth-text)' }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Saved
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Management Name
                </label>
                <input
                  type="text"
                  value={mgrForm.name}
                  onChange={(e) => setMgrForm({ ...mgrForm, name: e.target.value })}
                  className="control-input w-full px-3 py-2 text-xs"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Management ID
                </label>
                <input
                  type="text"
                  value={mgrForm.managementId}
                  onChange={(e) => setMgrForm({ ...mgrForm, managementId: e.target.value })}
                  className="control-input w-full px-3 py-2 font-mono text-xs"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Email Address
                </label>
                <input
                  type="email"
                  value={mgrForm.email}
                  onChange={(e) => setMgrForm({ ...mgrForm, email: e.target.value })}
                  className="control-input w-full px-3 py-2 text-xs"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Department / Division
                </label>
                <input
                  type="text"
                  value={mgrForm.department}
                  onChange={(e) => setMgrForm({ ...mgrForm, department: e.target.value })}
                  className="control-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
              >
                <Save className="h-3.5 w-3.5" />
                Save Management Profile
              </button>
            </div>
          </form>

          <form
            onSubmit={handleMgrPasswordSubmit}
            noValidate
            className="surface-card space-y-4 p-5"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Change Password
                </h3>
              </div>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {session.authMode === 'backend' ? 'Server Auth' : 'Local Auth'}
              </span>
            </div>

            {passwordFeedback && (
              <AlertBanner
                variant={passwordFeedback.variant}
                message={passwordFeedback.message}
              />
            )}

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Current Password
                </label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                  }
                  className="control-input w-full px-3 py-2 text-xs"
                />
                {passwordErrors.currentPassword && (
                  <p className="mt-1 text-xs" style={{ color: 'var(--status-alert-text)' }}>
                    {passwordErrors.currentPassword}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                    }
                    className="control-input w-full px-3 py-2 text-xs"
                  />
                  {passwordErrors.newPassword && (
                    <p className="mt-1 text-xs" style={{ color: 'var(--status-alert-text)' }}>
                      {passwordErrors.newPassword}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                    }
                    className="control-input w-full px-3 py-2 text-xs"
                  />
                  {passwordErrors.confirmPassword && (
                    <p className="mt-1 text-xs" style={{ color: 'var(--status-alert-text)' }}>
                      {passwordErrors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-[var(--text-secondary)]">
                Policy: min {settings.security.passwordPolicy.minLength} chars
              </span>
              <button
                type="submit"
                disabled={isUpdatingPassword}
                className="btn-primary px-4 py-2 text-xs font-semibold disabled:opacity-50"
              >
                {isUpdatingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2. OPERATOR MANAGEMENT */}
      {activeTab === 'operators' && (
        <div className="space-y-5">
          <div className="surface-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={opSearch}
                  onChange={(e) => setOpSearch(e.target.value)}
                  placeholder="Search by Operator ID, name, or email..."
                  className="control-input w-full py-2 pr-3 pl-9 text-xs"
                />
              </div>

              <select
                value={opStatusFilter}
                onChange={(e) => setOpStatusFilter(e.target.value as OperatorStatusFilter)}
                className="control-input px-3 py-2 text-xs"
                aria-label="Filter operators by status"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingOperator(null);
                setFormModalOpen(true);
              }}
              className="btn-forest inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Operator
            </button>
          </div>

          <DataTable columns={operatorColumns} data={filteredOperators} />

          <OperatorFormModal
            isOpen={formModalOpen}
            onClose={() => {
              setFormModalOpen(false);
              setEditingOperator(null);
            }}
            initialOperator={editingOperator}
            onSubmit={handleOperatorFormSubmit}
          />

          <OperatorActivityModal
            operator={activityOperator}
            detections={detections}
            onClose={() => setActivityOperator(null)}
          />

          <Modal
            isOpen={Boolean(resetModalTarget)}
            onClose={() => {
              setResetModalTarget(null);
              setResetResult(null);
            }}
            title={`Reset Operator Password · ${resetModalTarget?.operatorId || ''}`}
            subtitle="Secure password reset workflow via backend administration endpoint"
            maxWidth="max-w-md"
          >
            {resetModalTarget && (
              <div className="space-y-4 text-xs">
                <p className="leading-relaxed text-[var(--text-secondary)]">
                  Initiating a password reset sends an administrative request to{' '}
                  <code className="font-mono font-semibold text-[var(--text-primary)]">
                    POST /api/operators/{resetModalTarget.operatorId}/reset-password
                  </code>{' '}
                  for <strong className="text-[var(--text-primary)]">{resetModalTarget.name}</strong>.
                  Credentials are never generated or stored in plaintext in the browser.
                </p>

                {resetResult && (
                  <AlertBanner
                    variant={resetResult.ok ? 'success' : 'warning'}
                    message={resetResult.ok ? resetResult.message : resetResult.error}
                  />
                )}

                <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setResetModalTarget(null);
                      setResetResult(null);
                    }}
                    className="btn-outline px-4 py-2 font-medium"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmPasswordReset}
                    className="btn-primary px-4 py-2 font-semibold"
                  >
                    Trigger Backend Reset
                  </button>
                </div>
              </div>
            )}
          </Modal>
        </div>
      )}

      {/* 3. SYSTEM SETTINGS */}
      {activeTab === 'system' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="space-y-6">
            {/* Theme & Application Preferences */}
            <div className="surface-card space-y-4 p-5">
              <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
                <Palette className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Application &amp; Theme Preferences
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {THEME_PRESETS.map((preset) => {
                  const active = settings.theme === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => updateSettings((prev) => ({ ...prev, theme: preset.id }))}
                      className="rounded-xl border p-3 text-left transition"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--accent-soft)',
                              borderColor: 'var(--accent-primary)',
                            }
                          : {
                              backgroundColor: 'var(--bg-inset)',
                              borderColor: 'var(--border-subtle)',
                            }
                      }
                    >
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {preset.label}
                      </p>
                      <div className="mt-2 flex items-center gap-1">
                        {preset.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-3 w-3 rounded-md border border-[var(--border-strong)]"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Detection Preferences */}
            <div className="surface-card space-y-4 p-5">
              <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
                <Sliders className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Detection Preferences
                </h3>
              </div>

              <div className="surface-inset p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--text-primary)]">
                    Low-Confidence Flag Threshold
                  </span>
                  <span className="font-mono font-bold text-[var(--text-primary)]">
                    {settings.detectionPreferences.confidenceThreshold}%
                  </span>
                </div>
                <input
                  type="range"
                  min={65}
                  max={98}
                  value={settings.detectionPreferences.confidenceThreshold}
                  onChange={(e) =>
                    handleDetectionPrefChange('confidenceThreshold', Number(e.target.value))
                  }
                  className="mt-2 w-full"
                />
              </div>

              <label className="surface-inset flex cursor-pointer items-center justify-between gap-4 p-3 text-xs">
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    Show Bounding Box Overlay
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Display ROI bounding rectangle over vehicle frame results
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(settings.detectionPreferences.showBoundingBoxOverlay)}
                  onChange={(e) =>
                    handleDetectionPrefChange('showBoundingBoxOverlay', e.target.checked)
                  }
                  className="h-4 w-4"
                />
              </label>
            </div>

            {/* Notification Settings */}
            <div className="surface-card space-y-3 p-5">
              <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
                <Bell className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Notification Settings
                </h3>
              </div>

              {notificationItems.map((item) => (
                <label
                  key={item.key}
                  className="surface-inset flex cursor-pointer items-center justify-between gap-4 p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">{item.label}</p>
                    <p className="text-[11px] text-[var(--text-secondary)]">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.notifications[item.key])}
                    onChange={() => handleNotifToggle(item.key)}
                    className="h-4 w-4"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Backend Connection & System Health */}
          <div className="space-y-6">
            <div className="surface-card space-y-4 p-5">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Backend Connection &amp; Health
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setApiBaseUrl(apiUrlInput);
                    apiHealth.refreshHealth();
                  }}
                  className="btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${apiHealth.state === 'checking' ? 'animate-spin' : ''}`}
                  />
                  Test Connection
                </button>
              </div>

              <div className="surface-inset space-y-3 p-4 text-xs">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                    Python Backend Base URL
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={apiUrlInput}
                      onChange={(e) => setApiUrlInput(e.target.value)}
                      className="control-input flex-1 px-3 py-1.5 font-mono text-xs"
                      placeholder={DEFAULT_API_BASE_URL}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setApiUrlInput(DEFAULT_API_BASE_URL);
                        setApiBaseUrl(DEFAULT_API_BASE_URL);
                        apiHealth.refreshHealth();
                      }}
                      className="btn-outline px-3 py-1.5 text-xs"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                  <span className="text-[var(--text-secondary)]">Health Check (/api/health)</span>
                  {apiHealth.state === 'online' ? (
                    <span
                      className="inline-flex items-center gap-1.5 font-semibold"
                      style={{ color: 'var(--status-auth-text)' }}
                    >
                      <Wifi className="h-3.5 w-3.5" />
                      Connected ({apiHealth.latencyMs}ms)
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1.5 font-semibold"
                      style={{ color: 'var(--status-warn-text)' }}
                    >
                      <WifiOff className="h-3.5 w-3.5" />
                      Offline
                    </span>
                  )}
                </div>

                {apiHealth.error && <AlertBanner variant="error" message={apiHealth.error} />}
              </div>

              <div className="max-h-72 overflow-y-auto rounded-xl border border-[var(--border-subtle)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-inset)] text-[10px] text-[var(--text-secondary)] uppercase">
                    <tr>
                      <th className="px-3 py-2">Method</th>
                      <th className="px-3 py-2">Endpoint</th>
                      <th className="px-3 py-2">Purpose</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {API_CONTRACT_ENDPOINTS.map((ep) => (
                      <tr key={`${ep.method}-${ep.path}`} className="bg-[var(--bg-surface)]">
                        <td
                          className="px-3 py-2 font-mono font-semibold"
                          style={{ color: 'var(--accent-primary)' }}
                        >
                          {ep.method}
                        </td>
                        <td className="px-3 py-2 font-mono text-[var(--text-primary)]">{ep.path}</td>
                        <td className="px-3 py-2 text-[var(--text-secondary)]">{ep.purpose}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="surface-card space-y-2.5 p-5 text-xs">
              <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
                <Cpu className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  System Health Information
                </h3>
              </div>
              {[
                ['Application', 'ALPR Vision — Role-Based Recognition Console'],
                ['Frontend Stack', 'React 18 · TypeScript · Vite · Tailwind CSS v4 · Recharts · Axios'],
                ['Backend Integration', 'Python Flask / FastAPI REST Ready'],
                ['Active Operators', `${operators.filter((o) => o.status === 'Active').length} Active`],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="surface-inset flex items-center justify-between gap-2 px-3 py-2"
                >
                  <span className="text-[var(--text-secondary)]">{k}</span>
                  <span className="font-mono font-medium text-[var(--text-primary)]">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. SECURITY SETTINGS */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {/* Session Management & Preferences */}
          <div className="space-y-6">
            <div className="surface-card space-y-4 p-5 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Session Management
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    navigate('/login', { replace: true });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--status-alert-bg)',
                    border: '1px solid var(--status-alert-border)',
                    color: 'var(--status-alert-text)',
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  End Session
                </button>
              </div>

              <div className="space-y-2">
                <div className="surface-inset flex items-center justify-between px-3 py-2.5">
                  <span className="text-[var(--text-secondary)]">Authenticated Identity</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {session.user?.id} ({session.role})
                  </span>
                </div>
                <div className="surface-inset flex items-center justify-between px-3 py-2.5">
                  <span className="text-[var(--text-secondary)]">Persistence Mode</span>
                  <span className="font-mono font-medium text-[var(--text-primary)]">
                    {session.rememberMe ? 'localStorage (Remembered)' : 'sessionStorage (Session)'}
                  </span>
                </div>
                <div className="surface-inset flex items-center justify-between px-3 py-2.5">
                  <span className="text-[var(--text-secondary)]">Auth Transport</span>
                  <span className="font-mono font-medium text-[var(--text-primary)]">
                    {session.authMode === 'backend' ? 'Backend Session Token' : 'Local Session'}
                  </span>
                </div>
              </div>

              <div className="surface-inset flex items-center justify-between gap-4 p-3">
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    Idle Session Timeout (Minutes)
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Recommended backend token expiration policy
                  </p>
                </div>
                <select
                  value={settings.security.sessionTimeoutMinutes}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      security: {
                        ...prev.security,
                        sessionTimeoutMinutes: Number(e.target.value),
                      },
                    }))
                  }
                  className="control-input px-2.5 py-1.5 font-mono text-xs"
                >
                  <option value={15}>15 min</option>
                  <option value={30}>30 min</option>
                  <option value={60}>60 min</option>
                  <option value={120}>120 min</option>
                </select>
              </div>
            </div>

            {/* Password Policy */}
            <div className="surface-card space-y-3 p-5 text-xs">
              <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
                <KeyRound className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Password Policy
                </h3>
              </div>

              <div className="surface-inset flex items-center justify-between p-3">
                <span className="font-medium text-[var(--text-primary)]">Minimum Length</span>
                <select
                  value={settings.security.passwordPolicy.minLength}
                  onChange={(e) => handlePolicyChange('minLength', Number(e.target.value))}
                  className="control-input px-2.5 py-1 font-mono text-xs"
                >
                  <option value={8}>8 characters</option>
                  <option value={10}>10 characters</option>
                  <option value={12}>12 characters</option>
                </select>
              </div>

              {passwordRules.map((rule) => (
                <label
                  key={rule.key}
                  className="surface-inset flex cursor-pointer items-center justify-between p-3"
                >
                  <span className="font-medium text-[var(--text-primary)]">{rule.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.security.passwordPolicy[rule.key])}
                    onChange={(e) => handlePolicyChange(rule.key, e.target.checked)}
                    className="h-4 w-4"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Role-Based Access Matrix */}
          <div className="surface-card space-y-4 p-5 text-xs">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
              <Shield className="h-4 w-4" style={{ color: 'var(--accent-secondary)' }} />
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Role-Based Access Control Matrix
              </h3>
            </div>

            <p className="leading-relaxed text-[var(--text-secondary)]">
              Access restrictions are enforced at route level via <code className="font-mono">ProtectedRoute</code> and must be mirrored in backend API middleware for production deployments.
            </p>

            <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-inset)] text-[10px] text-[var(--text-secondary)] uppercase">
                  <tr>
                    <th className="px-3.5 py-2.5">Module / Capability</th>
                    <th className="px-3.5 py-2.5">Operator</th>
                    <th className="px-3.5 py-2.5">Management</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {[
                    ['Role Dashboard', 'Allowed', 'Allowed'],
                    ['License Plate Detection', 'Allowed', 'Allowed'],
                    ['Upload Vehicle Media (Image & Video)', 'Allowed', 'Allowed'],
                    ['Detection History & CSV Export', 'Allowed', 'Allowed'],
                    ['Centralized Vehicle Records Intake', 'Allowed', 'Allowed'],
                    ['Profile & Password Management', 'Restricted', 'Allowed'],
                    ['Analytics & Printable Reports', 'Denied', 'Allowed'],
                    ['Operator Account Management', 'Denied', 'Allowed'],
                    ['System & Security Settings', 'Denied', 'Allowed'],
                  ].map(([cap, opPerm, mgmtPerm]) => (
                    <tr key={cap} className="bg-[var(--bg-surface)]">
                      <td className="px-3.5 py-2.5 font-medium text-[var(--text-primary)]">{cap}</td>
                      <td
                        className="px-3.5 py-2.5 font-mono font-semibold"
                        style={{
                          color:
                            opPerm === 'Allowed'
                              ? 'var(--status-auth-text)'
                              : 'var(--status-alert-text)',
                        }}
                      >
                        {opPerm}
                      </td>
                      <td
                        className="px-3.5 py-2.5 font-mono font-semibold"
                        style={{ color: 'var(--status-auth-text)' }}
                      >
                        {mgmtPerm}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  BASE_DASHBOARD_STATS,
  CHECKPOINT_GATES,
  DEFAULT_PASSWORD_POLICY,
  INITIAL_DETECTION_HISTORY,
  INITIAL_OPERATORS,
  INITIAL_VEHICLE_RECORDS,
} from '../data/demoData';
import { useApiHealth } from '../hooks/useApiHealth';
import {
  createVehicleEntryApi,
  deleteVehicleEntryApi,
  getDashboardStatistics,
  getDetectionHistory,
  getVehicleEntriesApi,
  getVehicles,
  updateVehicleEntryApi,
} from '../services/api';
import {
  createOperatorAccount,
  fetchOperatorsList,
  requestOperatorPasswordReset,
  toggleOperatorActivation,
  updateOperatorAccount,
} from '../services/operatorService';
import { getCurrentTimeString, getTodayIsoDate } from '../utils/formatters';
import { OPERATORS_STORAGE_KEY, SETTINGS_STORAGE_KEY, useAuth } from './AuthContext';
import type {
  ActiveUserProfile,
  ApiHealthStatus,
  AppSettings,
  DashboardStats,
  DetectionOutput,
  DetectionRecord,
  ManagementProfile,
  OperatorAccount,
  OperatorFormValues,
  OperatorStatus,
  SystemNotification,
  ThemePreset,
  VehicleEntryInput,
  VehicleRecord,
} from '../types/alpr';

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'olive-graphite',
    label: 'Olive & Graphite',
    desc: 'Warm off-white workspace · Charcoal sidebar',
    swatches: ['#F7F6F2', '#FFFFFF', '#252824', '#78845A', '#405A45'],
  },
  {
    id: 'warm-sand',
    label: 'Warm Sand & Forest',
    desc: 'Stone paper surface · Forest green accents',
    swatches: ['#F3F0E8', '#FCFBF8', '#222520', '#405A45', '#D6A04A'],
  },
  {
    id: 'charcoal-control',
    label: 'Charcoal Control',
    desc: 'Low-glare dark graphite · Muted sage olive',
    swatches: ['#1B1D1A', '#252824', '#8C9B68', '#5B7D61', '#D6A04A'],
  },
];

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'olive-graphite',
  operatorProfile: {
    name: 'Arjun Mehta',
    operatorId: 'OP-2048',
    username: 'arjun.mehta',
    email: 'arjun.mehta@alpr-vision.local',
    station: 'GATE-01 · North Entry',
  },
  managementProfile: {
    name: 'Kavita Rao',
    managementId: 'MGR-1001',
    username: 'admin.ops',
    email: 'kavita.rao@alpr-vision.local',
    department: 'Central ALPR Operations',
  },
  notifications: {
    failedRecognition: true,
    lowConfidence: true,
    backendDisconnect: true,
    dailyDigest: false,
    operatorStatusChanges: true,
  },
  detectionPreferences: {
    confidenceThreshold: 85,
    maxImageSizeMb: 10,
    autoSaveDetections: true,
    showBoundingBoxOverlay: true,
  },
  systemPreferences: {
    dateFormat: 'YYYY-MM-DD',
    defaultPageSize: 8,
    compactTables: false,
  },
  security: {
    sessionTimeoutMinutes: 60,
    requireStrongPasswords: true,
    auditTrailEnabled: true,
    passwordPolicy: DEFAULT_PASSWORD_POLICY,
  },
};

const VEHICLES_STORAGE_KEY = 'alpr_vision_vehicle_registry_v2';

function loadStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const validTheme = THEME_PRESETS.some((t) => t.id === parsed.theme)
      ? parsed.theme!
      : DEFAULT_SETTINGS.theme;

    return {
      theme: validTheme,
      operatorProfile: {
        ...DEFAULT_SETTINGS.operatorProfile,
        ...(parsed.operatorProfile || {}),
      },
      managementProfile: {
        ...DEFAULT_SETTINGS.managementProfile,
        ...(parsed.managementProfile || {}),
      },
      notifications: { ...DEFAULT_SETTINGS.notifications, ...(parsed.notifications || {}) },
      detectionPreferences: {
        ...DEFAULT_SETTINGS.detectionPreferences,
        ...(parsed.detectionPreferences || {}),
      },
      systemPreferences: {
        ...DEFAULT_SETTINGS.systemPreferences,
        ...(parsed.systemPreferences || {}),
      },
      security: {
        ...DEFAULT_SETTINGS.security,
        ...(parsed.security || {}),
        passwordPolicy: {
          ...DEFAULT_PASSWORD_POLICY,
          ...(parsed.security?.passwordPolicy || {}),
        },
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadStoredOperators(): OperatorAccount[] {
  try {
    const raw = localStorage.getItem(OPERATORS_STORAGE_KEY);
    if (!raw) return INITIAL_OPERATORS;
    const parsed = JSON.parse(raw) as OperatorAccount[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_OPERATORS;
  } catch {
    return INITIAL_OPERATORS;
  }
}

function loadStoredVehicles(): VehicleRecord[] {
  try {
    const raw = localStorage.getItem(VEHICLES_STORAGE_KEY);
    if (!raw) return INITIAL_VEHICLE_RECORDS;
    const parsed = JSON.parse(raw) as VehicleRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_VEHICLE_RECORDS;
  } catch {
    return INITIAL_VEHICLE_RECORDS;
  }
}

export interface AppContextValue {
  apiHealth: ApiHealthStatus;
  settings: AppSettings;
  updateSettings: (updater: Partial<AppSettings> | ((prev: AppSettings) => AppSettings)) => void;
  updateManagementProfile: (patch: Partial<ManagementProfile>) => void;
  activeUserProfile: ActiveUserProfile;
  detections: DetectionRecord[];
  recordDetectionResult: (
    result: DetectionOutput,
    imageUrl: string | null,
    meta?: { camera?: string; sourceType?: string }
  ) => DetectionRecord;
  dashboardStats: DashboardStats;
  vehicleRecords: VehicleRecord[];
  saveVehicleEntry: (
    entry: VehicleEntryInput
  ) => Promise<{ ok: boolean; record?: VehicleRecord; syncedToBackend?: boolean; error?: string }>;
  updateVehicleEntry: (
    recordId: string,
    patch: Partial<VehicleRecord>
  ) => Promise<{ ok: boolean; syncedToBackend: boolean }>;
  deleteVehicleEntry: (recordId: string) => Promise<{ ok: boolean }>;
  operators: OperatorAccount[];
  addOperator: (
    form: OperatorFormValues
  ) => Promise<{ ok: boolean; operator?: OperatorAccount; syncedToBackend?: boolean; error?: string }>;
  editOperator: (
    operatorId: string,
    patch: Partial<OperatorFormValues>
  ) => Promise<{ ok: boolean; syncedToBackend?: boolean; error?: string }>;
  setOperatorStatus: (
    operatorId: string,
    nextStatus: OperatorStatus
  ) => Promise<{ ok: boolean; syncedToBackend?: boolean; error?: string }>;
  triggerOperatorPasswordReset: (
    operatorId: string
  ) => Promise<{ ok: boolean; syncedToBackend?: boolean; backendUnavailable?: boolean; message?: string; error?: string }>;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  notifications: SystemNotification[];
  addNotification: (notif: Omit<SystemNotification, 'id' | 'time' | 'read'>) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { session, updateSessionUser } = useAuth();
  const apiHealth = useApiHealth(30000);

  const [settings, setSettings] = useState<AppSettings>(loadStoredSettings);
  const [operators, setOperators] = useState<OperatorAccount[]>(loadStoredOperators);
  const [vehicles, setVehicles] = useState<VehicleRecord[]>(loadStoredVehicles);
  const [detections, setDetections] = useState<DetectionRecord[]>(INITIAL_DETECTION_HISTORY);
  const [remoteStats, setRemoteStats] = useState<Record<string, number> | null>(null);
  const [liveDetectionsDelta, setLiveDetectionsDelta] = useState({
    total: 0,
    recognized: 0,
    failed: 0,
    today: 0,
  });
  const [globalSearch, setGlobalSearch] = useState('');
  const [notifications, setNotifications] = useState<SystemNotification[]>([
    {
      id: 'notif-1',
      title: 'System Ready',
      message: 'Vehicle plate recognition and centralized vehicle registry initialized.',
      time: '14:12',
      type: 'info',
      read: false,
    },
    {
      id: 'notif-2',
      title: 'Low-Confidence Detection',
      message: 'Frame DET-1045 at CAM-01 returned 49.2% confidence (Failed).',
      time: '13:18',
      type: 'warning',
      read: false,
    },
  ]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme || 'olive-graphite');
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(OPERATORS_STORAGE_KEY, JSON.stringify(operators));
    } catch {
      // ignore storage errors
    }
  }, [operators]);

  useEffect(() => {
    try {
      localStorage.setItem(VEHICLES_STORAGE_KEY, JSON.stringify(vehicles));
    } catch {
      // ignore storage errors
    }
  }, [vehicles]);

  useEffect(() => {
    if (apiHealth.state !== 'online' || !session.authenticated) return;

    let cancelled = false;
    async function syncFromBackend() {
      const results = await Promise.allSettled([
        getDashboardStatistics(),
        getDetectionHistory({ limit: 50 }),
        getVehicleEntriesApi(),
        getVehicles(),
        session.role === 'management' ? fetchOperatorsList() : Promise.resolve(null),
      ]);

      if (cancelled) return;

      const [statsRes, historyRes, entriesRes, vehiclesRes, opsRes] = results;

      if (statsRes.status === 'fulfilled' && statsRes.value) {
        setRemoteStats(statsRes.value);
      }
      if (historyRes.status === 'fulfilled') {
        const val = historyRes.value;
        const items = Array.isArray(val) ? val : val?.records;
        if (Array.isArray(items) && items.length > 0) {
          setDetections(items);
        }
      }
      if (entriesRes.status === 'fulfilled') {
        const val = entriesRes.value;
        const eItems = Array.isArray(val) ? val : val?.entries;
        if (Array.isArray(eItems) && eItems.length > 0) {
          setVehicles(eItems);
        }
      } else if (vehiclesRes.status === 'fulfilled') {
        const val = vehiclesRes.value;
        const vItems = Array.isArray(val) ? val : val?.vehicles;
        if (Array.isArray(vItems) && vItems.length > 0) {
          setVehicles(vItems);
        }
      }
      if (
        opsRes.status === 'fulfilled' &&
        opsRes.value &&
        opsRes.value.ok &&
        opsRes.value.operators &&
        opsRes.value.operators.length > 0
      ) {
        setOperators(opsRes.value.operators);
      }
    }

    syncFromBackend();
    return () => {
      cancelled = true;
    };
  }, [apiHealth.state, session.authenticated, session.role]);

  const addNotification = useCallback(
    (notif: Omit<SystemNotification, 'id' | 'time' | 'read'>) => {
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          time: getCurrentTimeString().slice(0, 5),
          read: false,
          ...notif,
        },
        ...prev.slice(0, 24),
      ]);
    },
    []
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const updateSettings = useCallback(
    (updater: Partial<AppSettings> | ((prev: AppSettings) => AppSettings)) => {
      setSettings((prev) =>
        typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }
      );
    },
    []
  );

  const updateManagementProfile = useCallback(
    (profilePatch: Partial<ManagementProfile>) => {
      setSettings((prev) => ({
        ...prev,
        managementProfile: { ...prev.managementProfile, ...profilePatch },
      }));
      if (session.role === 'management') {
        updateSessionUser({
          name: profilePatch.name,
          email: profilePatch.email,
        });
      }
    },
    [session.role, updateSessionUser]
  );

  const recordDetectionResult = useCallback(
    (
      result: DetectionOutput,
      imageUrl: string | null,
      meta: { camera?: string; sourceType?: string } = {}
    ): DetectionRecord => {
      const isRecognized = result.status === 'Recognized';
      const normalizedPlate = (result.plate_number || 'UNREADABLE').toUpperCase();
      const nowDate = getTodayIsoDate();
      const nowTime = getCurrentTimeString();
      const operatorId = session.user?.id || 'SYSTEM';
      const operatorName = session.user?.name || 'Active User';

      const newRecord: DetectionRecord = {
        id: `DET-${1050 + Math.floor(Math.random() * 8900)}`,
        plateNumber: normalizedPlate,
        vehicleType: result.vehicle_type || 'Unknown',
        date: nowDate,
        time: nowTime,
        confidence: Number(result.confidence ?? 0),
        processingTime: Number(result.processing_time ?? 0),
        status: isRecognized ? 'Recognized' : 'Failed',
        camera: meta.camera || CHECKPOINT_GATES[0].name,
        sourceType: meta.sourceType || 'Image Upload',
        operatorId,
        operatorName,
        boundingBox: result.bounding_box || null,
        plateImage: result.plate_image || null,
        imageUrl,
      };

      setDetections((prev) => [newRecord, ...prev]);
      setLiveDetectionsDelta((prev) => ({
        total: prev.total + 1,
        recognized: prev.recognized + (isRecognized ? 1 : 0),
        failed: prev.failed + (isRecognized ? 0 : 1),
        today: prev.today + 1,
      }));

      if (!isRecognized && settings.notifications.failedRecognition) {
        addNotification({
          title: 'Detection Failed',
          message: `Plate extraction failed on ${newRecord.sourceType} (${newRecord.confidence.toFixed(1)}%).`,
          type: 'warning',
        });
      } else if (
        isRecognized &&
        newRecord.confidence < settings.detectionPreferences.confidenceThreshold &&
        settings.notifications.lowConfidence
      ) {
        addNotification({
          title: 'Low-Confidence Plate Read',
          message: `${normalizedPlate} recognized at ${newRecord.confidence.toFixed(1)}% (below ${settings.detectionPreferences.confidenceThreshold}% threshold).`,
          type: 'warning',
        });
      }

      return newRecord;
    },
    [
      addNotification,
      session.user?.id,
      session.user?.name,
      settings.detectionPreferences.confidenceThreshold,
      settings.notifications.failedRecognition,
      settings.notifications.lowConfidence,
    ]
  );

  const saveVehicleEntry = useCallback(
    async (entryPayload: VehicleEntryInput) => {
      const normalizedPlate = String(entryPayload.plateNumber || '').trim().toUpperCase();
      if (!normalizedPlate) {
        return { ok: false, error: 'License plate number is required.' };
      }

      const nowDate = getTodayIsoDate();
      const nowTime = getCurrentTimeString();
      const recordedById = session.user?.id || 'SYSTEM';
      const recordedByRole = session.role || 'operator';

      const existing = vehicles.find((v) => v.plateNumber.toUpperCase() === normalizedPlate);

      const entryRecord: VehicleRecord = {
        id: existing?.id || `VEH-${100 + Math.floor(Math.random() * 899)}`,
        plateNumber: normalizedPlate,
        vehicleType: entryPayload.vehicleType || existing?.vehicleType || 'Car',
        makeModel: (entryPayload.makeModel || '').trim() || existing?.makeModel || '-',
        vehicleColor: (entryPayload.vehicleColor || '').trim() || existing?.vehicleColor || '-',
        driverName: (entryPayload.driverName || '').trim(),
        contactNumber: (entryPayload.contactNumber || '').trim() || existing?.contactNumber || '-',
        entryPurpose: entryPayload.entryPurpose || 'Visitor',
        gateId: entryPayload.gateId || CHECKPOINT_GATES[0].id,
        direction: (entryPayload.direction as 'Entry' | 'Exit') || 'Entry',
        permitNumber: (entryPayload.permitNumber || '').trim() || existing?.permitNumber || '-',
        registrationStatus: 'Recognized',
        firstDetectionDate: existing?.firstDetectionDate || nowDate,
        lastDetectionDate: nowDate,
        lastDetectionTime: nowTime,
        totalDetectionCount: (existing?.totalDetectionCount || 0) + 1,
        avgConfidence: Number(entryPayload.confidence ?? existing?.avgConfidence ?? 100),
        recordedById,
        recordedByRole,
        notes: (entryPayload.notes || '').trim(),
        snapshotUrl: entryPayload.snapshotUrl || existing?.snapshotUrl || null,
        dbSyncStatus: 'Pending DB',
      };

      let synced = false;
      if (apiHealth.state === 'online') {
        try {
          if (existing) {
            await updateVehicleEntryApi(existing.id, entryRecord);
          } else {
            await createVehicleEntryApi(entryRecord);
          }
          entryRecord.dbSyncStatus = 'Synced';
          synced = true;
        } catch {
          entryRecord.dbSyncStatus = 'Pending DB';
        }
      }

      setVehicles((prev) => {
        if (existing) {
          return prev.map((v) =>
            v.plateNumber.toUpperCase() === normalizedPlate ? entryRecord : v
          );
        }
        return [entryRecord, ...prev];
      });

      addNotification({
        title: existing ? 'Vehicle Record Updated' : 'Vehicle Record Saved',
        message: `${normalizedPlate} (${entryRecord.driverName || entryRecord.entryPurpose}) saved to Vehicle Records.`,
        type: 'success',
      });

      return { ok: true, record: entryRecord, syncedToBackend: synced };
    },
    [addNotification, apiHealth.state, session.role, session.user?.id, vehicles]
  );

  const updateVehicleEntry = useCallback(
    async (recordId: string, patch: Partial<VehicleRecord>) => {
      const nowDate = getTodayIsoDate();
      const nowTime = getCurrentTimeString();
      let synced = false;

      if (apiHealth.state === 'online') {
        try {
          await updateVehicleEntryApi(recordId, patch);
          synced = true;
        } catch {
          synced = false;
        }
      }

      setVehicles((prev) =>
        prev.map((v) =>
          v.id === recordId
            ? {
                ...v,
                ...patch,
                plateNumber: (patch.plateNumber || v.plateNumber).toUpperCase(),
                lastDetectionDate: nowDate,
                lastDetectionTime: nowTime,
                dbSyncStatus: synced ? 'Synced' : 'Pending DB',
              }
            : v
        )
      );

      return { ok: true, syncedToBackend: synced };
    },
    [apiHealth.state]
  );

  const deleteVehicleEntry = useCallback(
    async (recordId: string) => {
      if (apiHealth.state === 'online') {
        try {
          await deleteVehicleEntryApi(recordId);
        } catch {
          // continue updating local state
        }
      }
      setVehicles((prev) => prev.filter((v) => v.id !== recordId));
      return { ok: true };
    },
    [apiHealth.state]
  );

  const addOperator = useCallback(
    async (form: OperatorFormValues) => {
      const normalizedId = form.operatorId.trim().toUpperCase();
      if (operators.some((op) => op.operatorId.toUpperCase() === normalizedId)) {
        return { ok: false, error: `Operator ID "${normalizedId}" already exists.` };
      }

      const newOperator: OperatorAccount = {
        id: normalizedId,
        operatorId: normalizedId,
        username: form.username.trim().toLowerCase(),
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        contact: (form.contact || '').trim(),
        assignedGate: form.assignedGate || 'GATE-01',
        status: form.status || 'Active',
        createdAt: getTodayIsoDate(),
        lastActive: 'Never signed in',
        totalDetections: 0,
        recognizedCount: 0,
        avgConfidence: 0,
      };

      const apiRes = await createOperatorAccount(newOperator);
      if (!apiRes.ok && !apiRes.isNetworkError) {
        return { ok: false, error: apiRes.error };
      }

      setOperators((prev) => [apiRes.ok && apiRes.operator ? apiRes.operator : newOperator, ...prev]);

      if (settings.notifications.operatorStatusChanges) {
        addNotification({
          title: 'Operator Account Created',
          message: `${newOperator.name} (${newOperator.operatorId}) added.`,
          type: 'success',
        });
      }

      return { ok: true, operator: newOperator, syncedToBackend: apiRes.ok };
    },
    [addNotification, operators, settings.notifications.operatorStatusChanges]
  );

  const editOperator = useCallback(
    async (operatorId: string, patch: Partial<OperatorFormValues>) => {
      const apiRes = await updateOperatorAccount(operatorId, patch);
      if (!apiRes.ok && !apiRes.isNetworkError) {
        return { ok: false, error: apiRes.error };
      }

      setOperators((prev) =>
        prev.map((op) => (op.operatorId === operatorId ? { ...op, ...patch } : op))
      );

      if (settings.notifications.operatorStatusChanges) {
        addNotification({
          title: 'Operator Updated',
          message: `Updated account details for ${operatorId}.`,
          type: 'info',
        });
      }

      return { ok: true, syncedToBackend: apiRes.ok };
    },
    [addNotification, settings.notifications.operatorStatusChanges]
  );

  const setOperatorStatus = useCallback(
    async (operatorId: string, nextStatus: OperatorStatus) => {
      const apiRes = await toggleOperatorActivation(operatorId, nextStatus);
      if (!apiRes.ok && !apiRes.isNetworkError) {
        return { ok: false, error: apiRes.error };
      }

      setOperators((prev) =>
        prev.map((op) => (op.operatorId === operatorId ? { ...op, status: nextStatus } : op))
      );

      if (settings.notifications.operatorStatusChanges) {
        addNotification({
          title: `Operator ${nextStatus === 'Active' ? 'Activated' : 'Deactivated'}`,
          message: `Account ${operatorId} status set to ${nextStatus}.`,
          type: nextStatus === 'Active' ? 'success' : 'warning',
        });
      }

      return { ok: true, syncedToBackend: apiRes.ok };
    },
    [addNotification, settings.notifications.operatorStatusChanges]
  );

  const triggerOperatorPasswordReset = useCallback(
    async (operatorId: string) => {
      const apiRes = await requestOperatorPasswordReset(operatorId);
      if (apiRes.ok) {
        addNotification({
          title: 'Password Reset Dispatched',
          message: apiRes.message || 'Password reset triggered.',
          type: 'success',
        });
        return { ok: true, syncedToBackend: true, message: apiRes.message };
      }
      if (apiRes.isNetworkError) {
        return {
          ok: false,
          backendUnavailable: true,
          error:
            'Password reset requires an active backend connection (POST /api/operators/{operator_id}/reset-password).',
        };
      }
      return { ok: false, backendUnavailable: false, error: apiRes.error };
    },
    [addNotification]
  );

  const dashboardStats = useMemo<DashboardStats>(() => {
    const activeOperatorsCount = operators.filter((op) => op.status === 'Active').length;

    if (remoteStats) {
      return {
        totalVehicles:
          (remoteStats.total_vehicles ?? BASE_DASHBOARD_STATS.totalVehicles) +
          liveDetectionsDelta.total,
        recognizedPlates:
          (remoteStats.recognized_plates ?? BASE_DASHBOARD_STATS.recognizedPlates) +
          liveDetectionsDelta.recognized,
        failedAttempts:
          (remoteStats.failed_attempts ?? BASE_DASHBOARD_STATS.failedAttempts) +
          liveDetectionsDelta.failed,
        detectedToday:
          (remoteStats.detected_today ?? BASE_DASHBOARD_STATS.detectedToday) +
          liveDetectionsDelta.today,
        avgConfidence: remoteStats.avg_confidence ?? BASE_DASHBOARD_STATS.avgConfidence,
        avgProcessingTime:
          remoteStats.avg_processing_time ?? BASE_DASHBOARD_STATS.avgProcessingTime,
        activeOperatorsCount,
        totalOperatorsCount: operators.length,
        totalSavedRecords: vehicles.length,
        isLiveBackend: true,
      };
    }

    return {
      totalVehicles: BASE_DASHBOARD_STATS.totalVehicles + liveDetectionsDelta.total,
      recognizedPlates: BASE_DASHBOARD_STATS.recognizedPlates + liveDetectionsDelta.recognized,
      failedAttempts: BASE_DASHBOARD_STATS.failedAttempts + liveDetectionsDelta.failed,
      detectedToday: BASE_DASHBOARD_STATS.detectedToday + liveDetectionsDelta.today,
      avgConfidence: BASE_DASHBOARD_STATS.avgConfidence,
      avgProcessingTime: BASE_DASHBOARD_STATS.avgProcessingTime,
      activeOperatorsCount,
      totalOperatorsCount: operators.length,
      totalSavedRecords: vehicles.length,
      isLiveBackend: false,
    };
  }, [liveDetectionsDelta, operators, remoteStats, vehicles.length]);

  const activeUserProfile = useMemo<ActiveUserProfile>(() => {
    if (session.role === 'management') {
      return {
        name: session.user?.name || settings.managementProfile.name,
        id: session.user?.id || settings.managementProfile.managementId,
        email: session.user?.email || settings.managementProfile.email,
        roleLabel: 'Management',
      };
    }
    const matchedOp = operators.find((op) => op.operatorId === session.user?.id);
    return {
      name: matchedOp?.name || session.user?.name || settings.operatorProfile.name,
      id: matchedOp?.operatorId || session.user?.id || settings.operatorProfile.operatorId,
      email: matchedOp?.email || session.user?.email || settings.operatorProfile.email,
      roleLabel: 'Operator',
    };
  }, [operators, session.role, session.user, settings.managementProfile, settings.operatorProfile]);

  return (
    <AppContext.Provider
      value={{
        apiHealth,
        settings,
        updateSettings,
        updateManagementProfile,
        activeUserProfile,
        detections,
        recordDetectionResult,
        dashboardStats,
        vehicleRecords: vehicles,
        saveVehicleEntry,
        updateVehicleEntry,
        deleteVehicleEntry,
        operators,
        addOperator,
        editOperator,
        setOperatorStatus,
        triggerOperatorPasswordReset,
        globalSearch,
        setGlobalSearch,
        notifications,
        addNotification,
        markAllNotificationsRead,
        clearNotifications,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}

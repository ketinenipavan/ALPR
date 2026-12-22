export type UserRole = 'operator' | 'management';
export type AuthMode = 'backend' | 'local';
export type ThemeId = 'olive-graphite' | 'warm-sand' | 'charcoal-control';

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  assignedGate?: string;
}

export interface AuthSession {
  authenticated: boolean;
  role: UserRole | null;
  user: AuthUser | null;
  token: string | null;
  authMode: AuthMode | null;
  rememberMe: boolean;
  assignedGate: string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
  role?: UserRole;
  rememberMe: boolean;
}

export interface AuthResult {
  ok: boolean;
  session?: AuthSession;
  error?: string;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type DetectionStatus = 'Recognized' | 'Failed';

export interface DetectionOutput {
  success: boolean;
  plate_number: string;
  vehicle_type: string;
  confidence: number;
  processing_time: number;
  bounding_box: BoundingBox | null;
  plate_image: string | null;
  status: DetectionStatus | string;
  message?: string | null;
  timestamp?: string;
}

export interface DetectionRecord {
  id: string;
  plateNumber: string;
  vehicleType: string;
  date: string;
  time: string;
  confidence: number;
  processingTime: number;
  status: DetectionStatus | string;
  camera: string;
  sourceType: string;
  operatorId: string;
  operatorName: string;
  boundingBox: BoundingBox | null;
  plateImage?: string | null;
  imageUrl?: string | null;
}

export type VehicleType = 'Car' | 'SUV' | 'Truck' | 'Van' | 'Bus' | 'Motorcycle' | string;
export type DirectionType = 'Entry' | 'Exit';

export interface VehicleRecord {
  id: string;
  plateNumber: string;
  vehicleType: VehicleType;
  makeModel: string;
  vehicleColor: string;
  driverName: string;
  contactNumber: string;
  entryPurpose: string;
  gateId: string;
  direction: DirectionType | string;
  permitNumber: string;
  registrationStatus: string;
  firstDetectionDate: string;
  lastDetectionDate: string;
  lastDetectionTime?: string;
  totalDetectionCount: number;
  avgConfidence: number;
  recordedById: string;
  recordedByRole: UserRole | string;
  notes: string;
  snapshotUrl?: string | null;
  dbSyncStatus: 'Synced' | 'Pending DB';
}

export interface VehicleEntryInput {
  plateNumber: string;
  vehicleType: string;
  makeModel: string;
  vehicleColor: string;
  driverName: string;
  contactNumber: string;
  entryPurpose: string;
  gateId: string;
  direction: string;
  permitNumber: string;
  notes: string;
  confidence?: number | null;
  snapshotUrl?: string | null;
}

export type OperatorStatus = 'Active' | 'Inactive';

export interface OperatorAccount {
  id: string;
  operatorId: string;
  username: string;
  name: string;
  email: string;
  contact: string;
  assignedGate: string;
  status: OperatorStatus;
  createdAt: string;
  lastActive: string;
  totalDetections: number;
  recognizedCount: number;
  avgConfidence: number;
}

export interface OperatorFormValues {
  operatorId: string;
  username: string;
  name: string;
  email: string;
  contact: string;
  assignedGate: string;
  status: OperatorStatus;
}

export interface PasswordPolicy {
  minLength: number;
  requireUppercase: boolean;
  requireNumber: boolean;
  requireSpecialChar: boolean;
  expirationDays: number;
  maxFailedAttempts: number;
}

export interface NotificationPreferences {
  failedRecognition: boolean;
  lowConfidence: boolean;
  backendDisconnect: boolean;
  dailyDigest: boolean;
  operatorStatusChanges: boolean;
}

export interface DetectionPreferences {
  confidenceThreshold: number;
  maxImageSizeMb: number;
  autoSaveDetections: boolean;
  showBoundingBoxOverlay: boolean;
}

export interface SystemPreferences {
  dateFormat: string;
  defaultPageSize: number;
  compactTables: boolean;
}

export interface SecuritySettings {
  sessionTimeoutMinutes: number;
  requireStrongPasswords: boolean;
  auditTrailEnabled: boolean;
  passwordPolicy: PasswordPolicy;
}

export interface OperatorProfile {
  name: string;
  operatorId: string;
  username: string;
  email: string;
  station: string;
}

export interface ManagementProfile {
  name: string;
  managementId: string;
  username: string;
  email: string;
  department: string;
}

export interface AppSettings {
  theme: ThemeId;
  operatorProfile: OperatorProfile;
  managementProfile: ManagementProfile;
  notifications: NotificationPreferences;
  detectionPreferences: DetectionPreferences;
  systemPreferences: SystemPreferences;
  security: SecuritySettings;
}

export interface ThemePreset {
  id: ThemeId;
  label: string;
  desc: string;
  swatches: string[];
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'info' | 'success' | 'warning' | 'alert';
  read: boolean;
}

export type ApiHealthState = 'checking' | 'online' | 'offline';

export interface ApiHealthStatus {
  state: ApiHealthState;
  latencyMs: number | null;
  lastChecked: Date | null;
  error: string | null;
  endpoint: string;
  details: Record<string, unknown> | null;
  refreshHealth: () => Promise<boolean>;
}

export interface CheckpointGate {
  id: string;
  name: string;
  cameraId: string;
}

export interface TrendPoint {
  label: string;
  date?: string;
  total: number;
  recognized: number;
  failed: number;
  accuracy: number;
}

export interface CategoryStat {
  category: string;
  count: number;
  percentage: number;
  color: string;
}

export interface ConfidenceBucket {
  range: string;
  count: number;
}

export interface DashboardStats {
  totalVehicles: number;
  recognizedPlates: number;
  failedAttempts: number;
  detectedToday: number;
  avgConfidence: number;
  avgProcessingTime: number;
  activeOperatorsCount: number;
  totalOperatorsCount: number;
  totalSavedRecords: number;
  isLiveBackend: boolean;
}

export interface ActiveUserProfile {
  name: string;
  id: string;
  email: string;
  roleLabel: string;
}

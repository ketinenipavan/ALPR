import type {
  CategoryStat,
  CheckpointGate,
  ConfidenceBucket,
  DetectionRecord,
  OperatorAccount,
  PasswordPolicy,
  TrendPoint,
  VehicleRecord,
} from '../types/alpr';

export const CHECKPOINT_GATES: CheckpointGate[] = [
  { id: 'GATE-01', name: 'GATE-01 · North Entry', cameraId: 'CAM-01' },
  { id: 'GATE-02', name: 'GATE-02 · Highway Toll Plaza', cameraId: 'CAM-02' },
  { id: 'GATE-03', name: 'GATE-03 · Freight & Dock Bay', cameraId: 'CAM-03' },
  { id: 'GATE-04', name: 'GATE-04 · South Exit Lane', cameraId: 'CAM-04' },
];

export const ENTRY_PURPOSES: string[] = [
  'Visitor',
  'Staff / Employee',
  'Delivery / Freight',
  'Resident',
  'Fleet / Transit',
  'Official / VIP',
];

export const VEHICLE_TYPES: string[] = ['Car', 'SUV', 'Truck', 'Van', 'Bus', 'Motorcycle'];

export const DEFAULT_PASSWORD_POLICY: PasswordPolicy = {
  minLength: 8,
  requireUppercase: true,
  requireNumber: true,
  requireSpecialChar: false,
  expirationDays: 90,
  maxFailedAttempts: 5,
};

export const SYSTEM_HEALTH_INFO = {
  pipelineLabel: 'OpenCV Preprocessing + YOLO Detector + CRNN OCR',
  detectorModel: 'YOLOv8s-ALPR',
  ocrModel: 'CRNN-v2 OCR Engine',
  avgLatencyMs: 38,
  uptimeLabel: '99.4%',
};

export const INITIAL_OPERATORS: OperatorAccount[] = [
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
    lastActive: '—',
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
    lastActive: '—',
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
    lastActive: '—',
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
    lastActive: '—',
    totalDetections: 0,
    recognizedCount: 0,
    avgConfidence: 0,
  },
];

export const INITIAL_DETECTION_HISTORY: DetectionRecord[] = [];

export const BASE_DASHBOARD_STATS = {
  totalVehicles: 0,
  recognizedPlates: 0,
  failedAttempts: 0,
  detectedToday: 0,
  avgConfidence: 0,
  avgProcessingTime: 0,
};

export const DAILY_TREND_DATA: TrendPoint[] = [];

export const WEEKLY_TREND_DATA: TrendPoint[] = [];

export const MONTHLY_TREND_DATA: TrendPoint[] = [];

export const VEHICLE_CATEGORY_DATA: CategoryStat[] = [];

export const CONFIDENCE_DISTRIBUTION_DATA: ConfidenceBucket[] = [];

export const INITIAL_VEHICLE_RECORDS: VehicleRecord[] = [];

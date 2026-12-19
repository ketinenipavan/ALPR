import axios, { type AxiosInstance } from 'axios';
import type {
  AuthUser,
  DetectionOutput,
  DetectionRecord,
  OperatorAccount,
  OperatorFormValues,
  VehicleRecord,
} from '../types/alpr';

const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') || 'http://localhost:8000';

const API_URL_STORAGE_KEY = 'alpr_api_base_url_v1';
const API_TIMEOUT = Number(import.meta.env.VITE_API_TIMEOUT) || 15000;

let authTokenProvider: () => string | null = () => null;

export function registerAuthTokenProvider(getterFn: () => string | null): void {
  authTokenProvider = typeof getterFn === 'function' ? getterFn : () => null;
}

export function getApiBaseUrl(): string {
  try {
    const saved = localStorage.getItem(API_URL_STORAGE_KEY);
    return saved ? saved.replace(/\/+$/, '') : DEFAULT_API_BASE_URL;
  } catch {
    return DEFAULT_API_BASE_URL;
  }
}

export function setApiBaseUrl(url: string): string {
  const clean = (url || DEFAULT_API_BASE_URL).trim().replace(/\/+$/, '');
  try {
    localStorage.setItem(API_URL_STORAGE_KEY, clean);
  } catch {
    // ignore storage failures
  }
  apiClient.defaults.baseURL = clean;
  return clean;
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: API_TIMEOUT,
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = authTokenProvider();
  if (token && !token.startsWith('local-session-')) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface NormalizedApiError {
  message: string;
  code: string;
  status: number | null;
  isNetworkError: boolean;
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  const activeUrl = getApiBaseUrl();
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return {
        message: `Backend server unreachable at ${activeUrl}. Ensure your Python Flask/FastAPI server is running with CORS enabled.`,
        code: error.code || 'NETWORK_ERROR',
        status: null,
        isNetworkError: true,
      };
    }

    const status = error.response.status;
    const data = error.response.data as Record<string, unknown> | undefined;
    const serverMessage =
      (typeof data?.detail === 'string' && data.detail) ||
      (typeof data?.message === 'string' && data.message) ||
      (typeof data?.error === 'string' && data.error) ||
      undefined;

    return {
      message: serverMessage || `Backend returned HTTP ${status}.`,
      code: `HTTP_${status}`,
      status,
      isNetworkError: false,
    };
  }

  return {
    message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    code: 'UNKNOWN_ERROR',
    status: null,
    isNetworkError: false,
  };
}

export interface LoginApiResponse {
  access_token?: string;
  token?: string;
  user?: Partial<AuthUser>;
}

/** POST /api/auth/login */
export async function loginApi(credentials: {
  username: string;
  password: string;
  role: string;
}): Promise<LoginApiResponse> {
  const response = await apiClient.post<LoginApiResponse>('/api/auth/login', credentials, {
    timeout: 6000,
  });
  return response.data;
}

/** POST /api/auth/logout */
export async function logoutApi(): Promise<unknown> {
  const response = await apiClient.post('/api/auth/logout', {}, { timeout: 4000 });
  return response.data;
}

/** GET /api/auth/me */
export async function fetchCurrentUserApi(): Promise<Partial<AuthUser>> {
  const response = await apiClient.get<Partial<AuthUser>>('/api/auth/me', { timeout: 5000 });
  return response.data;
}

/** POST /api/auth/change-password */
export async function changePasswordApi(payload: {
  current_password: string;
  new_password: string;
}): Promise<unknown> {
  const response = await apiClient.post('/api/auth/change-password', payload);
  return response.data;
}

/** POST /api/detect */
export async function detectLicensePlate(
  imageFile: File,
  onUploadProgress?: (pct: number) => void,
  metadata: { cameraId?: string; sourceType?: string } = {}
): Promise<Partial<DetectionOutput>> {
  const formData = new FormData();
  formData.append('image', imageFile);
  if (metadata.cameraId) formData.append('camera_id', metadata.cameraId);
  if (metadata.sourceType) formData.append('source_type', metadata.sourceType);

  const response = await apiClient.post<Partial<DetectionOutput>>('/api/detect', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (evt) => {
      if (onUploadProgress && evt.total) {
        onUploadProgress(Math.round((evt.loaded * 100) / evt.total));
      }
    },
  });

  return response.data;
}

/** POST /api/detect-video */
export async function detectVideoPlates(
  videoFile: File,
  onUploadProgress?: (pct: number) => void,
  metadata: { cameraId?: string } = {}
): Promise<{ detections?: Partial<DetectionOutput>[] } & Partial<DetectionOutput>> {
  const formData = new FormData();
  formData.append('video', videoFile);
  if (metadata.cameraId) formData.append('camera_id', metadata.cameraId);

  const response = await apiClient.post('/api/detect-video', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: Math.max(API_TIMEOUT, 60000),
    onUploadProgress: (evt) => {
      if (onUploadProgress && evt.total) {
        onUploadProgress(Math.round((evt.loaded * 100) / evt.total));
      }
    },
  });

  return response.data;
}

/** GET /api/history */
export async function getDetectionHistory(
  params: Record<string, unknown> = {}
): Promise<{ records?: DetectionRecord[] } | DetectionRecord[]> {
  const response = await apiClient.get('/api/history', { params });
  return response.data;
}

/** GET /api/statistics */
export async function getDashboardStatistics(): Promise<Record<string, number>> {
  const response = await apiClient.get('/api/statistics');
  return response.data;
}

/** GET /api/reports */
export async function getAnalyticsReports(
  params: Record<string, unknown> = {}
): Promise<Record<string, unknown>> {
  const response = await apiClient.get('/api/reports', { params });
  return response.data;
}

/** GET /api/vehicle/{plate_number} */
export async function getVehicleByPlate(plateNumber: string): Promise<Record<string, unknown>> {
  const encoded = encodeURIComponent(plateNumber.trim().toUpperCase());
  const response = await apiClient.get(`/api/vehicle/${encoded}`);
  return response.data;
}

/** GET /api/vehicles */
export async function getVehicles(
  params: Record<string, unknown> = {}
): Promise<{ vehicles?: VehicleRecord[] } | VehicleRecord[]> {
  const response = await apiClient.get('/api/vehicles', { params });
  return response.data;
}

/** GET /api/vehicle-entries */
export async function getVehicleEntriesApi(
  params: Record<string, unknown> = {}
): Promise<{ entries?: VehicleRecord[] } | VehicleRecord[]> {
  const response = await apiClient.get('/api/vehicle-entries', { params });
  return response.data;
}

/** POST /api/vehicle-entries */
export async function createVehicleEntryApi(payload: VehicleRecord): Promise<unknown> {
  const response = await apiClient.post('/api/vehicle-entries', payload);
  return response.data;
}

/** PUT /api/vehicle-entries/{entry_id} */
export async function updateVehicleEntryApi(
  entryId: string,
  payload: Partial<VehicleRecord>
): Promise<unknown> {
  const encoded = encodeURIComponent(entryId);
  const response = await apiClient.put(`/api/vehicle-entries/${encoded}`, payload);
  return response.data;
}

/** DELETE /api/vehicle-entries/{entry_id} */
export async function deleteVehicleEntryApi(entryId: string): Promise<unknown> {
  const encoded = encodeURIComponent(entryId);
  const response = await apiClient.delete(`/api/vehicle-entries/${encoded}`);
  return response.data;
}

/** GET /api/health */
export async function checkApiHealth(): Promise<{ online: boolean; latencyMs: number } & Record<string, unknown>> {
  const start = performance.now();
  const response = await apiClient.get('/api/health', { timeout: 5000 });
  const latencyMs = Math.round(performance.now() - start);
  const body =
    typeof response.data === 'object' && response.data !== null
      ? (response.data as Record<string, unknown>)
      : {};
  return {
    ...body,
    online: true,
    latencyMs,
  };
}

/** GET /api/operators */
export async function getOperatorsApi(
  params: Record<string, unknown> = {}
): Promise<{ operators?: OperatorAccount[] } | OperatorAccount[]> {
  const response = await apiClient.get('/api/operators', { params });
  return response.data;
}

/** POST /api/operators */
export async function createOperatorApi(
  payload: OperatorAccount
): Promise<{ operator?: OperatorAccount } & Partial<OperatorAccount>> {
  const response = await apiClient.post('/api/operators', payload);
  return response.data;
}

/** PUT /api/operators/{operator_id} */
export async function updateOperatorApi(
  operatorId: string,
  payload: Partial<OperatorFormValues>
): Promise<{ operator?: OperatorAccount } & Partial<OperatorAccount>> {
  const encoded = encodeURIComponent(operatorId);
  const response = await apiClient.put(`/api/operators/${encoded}`, payload);
  return response.data;
}

/** DELETE /api/operators/{operator_id} */
export async function deactivateOperatorApi(operatorId: string): Promise<unknown> {
  const encoded = encodeURIComponent(operatorId);
  const response = await apiClient.delete(`/api/operators/${encoded}`);
  return response.data;
}

/** POST /api/operators/{operator_id}/reset-password */
export async function resetOperatorPasswordApi(
  operatorId: string,
  payload: Record<string, unknown> = {}
): Promise<{ message?: string }> {
  const encoded = encodeURIComponent(operatorId);
  const response = await apiClient.post(`/api/operators/${encoded}/reset-password`, payload);
  return response.data;
}

export { DEFAULT_API_BASE_URL };

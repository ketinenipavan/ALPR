import {
  createOperatorApi,
  deactivateOperatorApi,
  getOperatorsApi,
  normalizeApiError,
  resetOperatorPasswordApi,
  updateOperatorApi,
} from './api';
import type { OperatorAccount, OperatorFormValues, OperatorStatus } from '../types/alpr';

export interface OperatorServiceResult<T = unknown> {
  ok: boolean;
  source?: 'backend';
  isNetworkError?: boolean;
  error?: string;
  operators?: OperatorAccount[];
  operator?: OperatorAccount;
  message?: string;
  data?: T;
}

export async function fetchOperatorsList(): Promise<OperatorServiceResult> {
  try {
    const data = await getOperatorsApi();
    const list = Array.isArray(data) ? data : data?.operators || [];
    return { ok: true, source: 'backend', operators: list };
  } catch (err) {
    const normalized = normalizeApiError(err);
    return { ok: false, isNetworkError: normalized.isNetworkError, error: normalized.message };
  }
}

export async function createOperatorAccount(
  operatorPayload: OperatorAccount
): Promise<OperatorServiceResult> {
  try {
    const data = await createOperatorApi(operatorPayload);
    return {
      ok: true,
      source: 'backend',
      operator: (data?.operator || data) as OperatorAccount,
    };
  } catch (err) {
    const normalized = normalizeApiError(err);
    return {
      ok: false,
      isNetworkError: normalized.isNetworkError,
      error: normalized.message,
    };
  }
}

export async function updateOperatorAccount(
  operatorId: string,
  operatorPayload: Partial<OperatorFormValues>
): Promise<OperatorServiceResult> {
  try {
    const data = await updateOperatorApi(operatorId, operatorPayload);
    return {
      ok: true,
      source: 'backend',
      operator: (data?.operator || data) as OperatorAccount,
    };
  } catch (err) {
    const normalized = normalizeApiError(err);
    return {
      ok: false,
      isNetworkError: normalized.isNetworkError,
      error: normalized.message,
    };
  }
}

export async function toggleOperatorActivation(
  operatorId: string,
  nextStatus: OperatorStatus
): Promise<OperatorServiceResult> {
  try {
    if (nextStatus === 'Inactive') {
      const data = await deactivateOperatorApi(operatorId);
      return { ok: true, source: 'backend', data };
    }
    const data = await updateOperatorApi(operatorId, { status: nextStatus });
    return { ok: true, source: 'backend', data };
  } catch (err) {
    const normalized = normalizeApiError(err);
    return {
      ok: false,
      isNetworkError: normalized.isNetworkError,
      error: normalized.message,
    };
  }
}

export async function requestOperatorPasswordReset(
  operatorId: string,
  options: Record<string, unknown> = {}
): Promise<OperatorServiceResult> {
  try {
    const data = await resetOperatorPasswordApi(operatorId, options);
    return {
      ok: true,
      source: 'backend',
      message: data?.message || `Password reset workflow triggered for ${operatorId}.`,
    };
  } catch (err) {
    const normalized = normalizeApiError(err);
    return {
      ok: false,
      isNetworkError: normalized.isNetworkError,
      error: normalized.message,
    };
  }
}

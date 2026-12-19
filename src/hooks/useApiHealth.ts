import { useCallback, useEffect, useState } from 'react';
import { checkApiHealth, getApiBaseUrl, normalizeApiError } from '../services/api';
import type { ApiHealthState, ApiHealthStatus } from '../types/alpr';

export function useApiHealth(pollIntervalMs = 30000): ApiHealthStatus {
  const [status, setStatus] = useState<{
    state: ApiHealthState;
    latencyMs: number | null;
    lastChecked: Date | null;
    error: string | null;
    endpoint: string;
    details: Record<string, unknown> | null;
  }>({
    state: 'checking',
    latencyMs: null,
    lastChecked: null,
    error: null,
    endpoint: getApiBaseUrl(),
    details: null,
  });

  const refreshHealth = useCallback(async () => {
    const endpoint = getApiBaseUrl();
    setStatus((prev) => ({ ...prev, state: 'checking', endpoint }));
    try {
      const data = await checkApiHealth();
      setStatus({
        state: 'online',
        latencyMs: data.latencyMs ?? null,
        lastChecked: new Date(),
        error: null,
        endpoint,
        details: data,
      });
      return true;
    } catch (err) {
      const normalized = normalizeApiError(err);
      setStatus({
        state: 'offline',
        latencyMs: null,
        lastChecked: new Date(),
        error: normalized.message,
        endpoint,
        details: null,
      });
      return false;
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    const timer = setInterval(refreshHealth, pollIntervalMs);
    return () => clearInterval(timer);
  }, [refreshHealth, pollIntervalMs]);

  return { ...status, refreshHealth };
}

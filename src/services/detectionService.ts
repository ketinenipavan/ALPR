import { detectLicensePlate, detectVideoPlates, normalizeApiError } from './api';
import type { DetectionOutput } from '../types/alpr';

export interface SingleDetectionResponse {
  ok: boolean;
  unavailable?: boolean;
  result?: DetectionOutput;
  error?: string;
  code?: string;
}

export interface VideoDetectionResponse {
  ok: boolean;
  unavailable?: boolean;
  results?: DetectionOutput[];
  error?: string;
  code?: string;
}

export async function runPlateDetection(params: {
  imageFile: File;
  cameraId: string;
  sourceType: string;
  onUploadProgress?: (pct: number) => void;
}): Promise<SingleDetectionResponse> {
  try {
    const data = await detectLicensePlate(params.imageFile, params.onUploadProgress, {
      cameraId: params.cameraId,
      sourceType: params.sourceType,
    });

    if (!data || typeof data !== 'object') {
      return {
        ok: false,
        unavailable: false,
        error: 'Backend returned an invalid detection response payload.',
      };
    }

    const recognized =
      data.status === 'Recognized' ||
      (Boolean(data.success) && Boolean(data.plate_number) && data.plate_number !== 'UNREADABLE');

    return {
      ok: true,
      result: {
        success: recognized,
        plate_number: data.plate_number ? String(data.plate_number).toUpperCase() : 'UNREADABLE',
        vehicle_type: data.vehicle_type || 'Unknown',
        confidence: Number(data.confidence ?? 0),
        processing_time: Number(data.processing_time ?? 0),
        bounding_box: data.bounding_box || null,
        plate_image: data.plate_image || null,
        status: data.status || (recognized ? 'Recognized' : 'Failed'),
        message: data.message || null,
      },
    };
  } catch (err) {
    const normalized = normalizeApiError(err);
    return {
      ok: false,
      unavailable: normalized.isNetworkError || (normalized.status !== null && normalized.status >= 500),
      error: normalized.message,
      code: normalized.code,
    };
  }
}

export async function runVideoPlateDetection(params: {
  videoFile: File;
  cameraId: string;
  onUploadProgress?: (pct: number) => void;
}): Promise<VideoDetectionResponse> {
  try {
    const data = await detectVideoPlates(params.videoFile, params.onUploadProgress, {
      cameraId: params.cameraId,
    });
    const rawItems = Array.isArray(data?.detections) ? data.detections : data ? [data] : [];

    if (rawItems.length === 0) {
      return {
        ok: false,
        unavailable: false,
        error: 'Video processed but no license plate detections were returned.',
      };
    }

    const results: DetectionOutput[] = rawItems.map((item) => {
      const recognized =
        item.status === 'Recognized' ||
        (Boolean(item.success) && Boolean(item.plate_number) && item.plate_number !== 'UNREADABLE');
      return {
        success: recognized,
        plate_number: item.plate_number ? String(item.plate_number).toUpperCase() : 'UNREADABLE',
        vehicle_type: item.vehicle_type || 'Unknown',
        confidence: Number(item.confidence ?? 0),
        processing_time: Number(item.processing_time ?? 0),
        bounding_box: item.bounding_box || null,
        plate_image: item.plate_image || null,
        status: item.status || (recognized ? 'Recognized' : 'Failed'),
        timestamp: item.timestamp || '00:00',
      };
    });

    return { ok: true, results };
  } catch (err) {
    const normalized = normalizeApiError(err);
    return {
      ok: false,
      unavailable: normalized.isNetworkError || (normalized.status !== null && normalized.status >= 500),
      error: normalized.message,
      code: normalized.code,
    };
  }
}

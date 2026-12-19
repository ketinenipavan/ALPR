import type { BoundingBox } from '../types/alpr';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const ALLOWED_IMAGE_EXT = new Set(['jpg', 'jpeg', 'png']);
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_VIDEO_MIME = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-msvideo',
]);
const ALLOWED_VIDEO_EXT = new Set(['mp4', 'webm', 'mov', 'avi']);
export const MAX_VIDEO_SIZE_BYTES = 120 * 1024 * 1024; // 120 MB

export interface FileValidationResult {
  valid: boolean;
  kind?: 'image' | 'video';
  error?: string;
}

export function validateImageFile(file: File | null | undefined): FileValidationResult {
  if (!file) {
    return { valid: false, error: 'Please select an image file.' };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const hasValidMime = ALLOWED_IMAGE_MIME.has((file.type || '').toLowerCase());
  const hasValidExt = ALLOWED_IMAGE_EXT.has(ext);

  if (!hasValidMime && !hasValidExt) {
    return {
      valid: false,
      error: `Unsupported file format ("${file.name}"). Only JPG, JPEG, and PNG images are supported.`,
    };
  }

  if (file.size === 0) {
    return { valid: false, error: 'The selected image file is empty (0 bytes).' };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return { valid: false, error: `File size (${sizeMb} MB) exceeds the 10 MB maximum upload limit.` };
  }

  return { valid: true, kind: 'image' };
}

export function validateVideoFile(file: File | null | undefined): FileValidationResult {
  if (!file) {
    return { valid: false, error: 'Please select a video file.' };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const hasValidMime = ALLOWED_VIDEO_MIME.has((file.type || '').toLowerCase());
  const hasValidExt = ALLOWED_VIDEO_EXT.has(ext);

  if (!hasValidMime && !hasValidExt) {
    return {
      valid: false,
      error: `Unsupported video format ("${file.name}"). Use MP4, WEBM, MOV, or AVI.`,
    };
  }

  if (file.size === 0) {
    return { valid: false, error: 'The selected video file is empty (0 bytes).' };
  }

  if (file.size > MAX_VIDEO_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return { valid: false, error: `Video size (${sizeMb} MB) exceeds the 120 MB upload limit.` };
  }

  return { valid: true, kind: 'video' };
}

export function validateMediaFile(
  file: File | null | undefined,
  acceptMode: 'image' | 'both' = 'both'
): FileValidationResult {
  if (!file) return { valid: false, error: 'Please select a media file.' };
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const mime = (file.type || '').toLowerCase();
  const isVideo = mime.startsWith('video/') || ALLOWED_VIDEO_EXT.has(ext);

  if (isVideo) {
    if (acceptMode === 'image') {
      return { valid: false, error: 'Only JPG, JPEG, and PNG image files are accepted here.' };
    }
    return validateVideoFile(file);
  }

  return validateImageFile(file);
}

export interface CapturedFrame {
  dataUrl: string;
  file: File;
  width: number;
  height: number;
}

export function captureVideoFrame(
  videoEl: HTMLVideoElement | null,
  filename = 'camera-capture.jpg'
): Promise<CapturedFrame | null> {
  return new Promise((resolve) => {
    if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
      resolve(null);
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = videoEl.videoWidth;
    canvas.height = videoEl.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(null);
      return;
    }

    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          resolve(null);
          return;
        }
        resolve({
          dataUrl,
          file: new File([blob], filename, { type: 'image/jpeg' }),
          width: canvas.width,
          height: canvas.height,
        });
      },
      'image/jpeg',
      0.92
    );
  });
}

export function getImageDimensions(src: string | null): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function cropPlateFromImage(
  imageSrc: string | null | undefined,
  boundingBox: BoundingBox | null | undefined
): Promise<string | null> {
  return new Promise((resolve) => {
    if (!imageSrc || !boundingBox) {
      resolve(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const sx = Math.max(0, Math.round(boundingBox.x));
        const sy = Math.max(0, Math.round(boundingBox.y));
        const sw = Math.min(img.naturalWidth - sx, Math.round(boundingBox.width));
        const sh = Math.min(img.naturalHeight - sy, Math.round(boundingBox.height));

        if (sw <= 0 || sh <= 0) {
          resolve(null);
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageSrc;
  });
}

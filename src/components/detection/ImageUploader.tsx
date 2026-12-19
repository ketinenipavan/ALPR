import { useRef, useState, type DragEvent, type RefObject } from 'react';
import {
  AlertCircle,
  FileImage,
  Film,
  Loader2,
  RefreshCw,
  ScanLine,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { formatFileSize } from '../../utils/formatters';

interface ImageUploaderProps {
  file: File | null;
  mediaKind?: 'image' | 'video';
  acceptMode?: 'image' | 'both';
  previewUrl: string | null;
  dimensions?: { width: number; height: number } | null;
  videoRef?: RefObject<HTMLVideoElement>;
  error?: string;
  isUploading?: boolean;
  uploadProgress?: number;
  onFileSelect: (file: File) => void;
  onCaptureVideoFrame?: () => void;
  onRemove: () => void;
}

export default function ImageUploader({
  file,
  mediaKind = 'image',
  acceptMode = 'both',
  previewUrl,
  dimensions,
  videoRef,
  error,
  isUploading = false,
  uploadProgress = 0,
  onFileSelect,
  onCaptureVideoFrame,
  onRemove,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const acceptAttr =
    acceptMode === 'image'
      ? '.jpg,.jpeg,.png,image/jpeg,image/png'
      : '.jpg,.jpeg,.png,.mp4,.webm,.mov,.avi,image/jpeg,image/png,video/mp4,video/webm,video/quicktime';

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    onFileSelect(fileList[0]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isUploading) return;
    handleFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isUploading) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept={acceptAttr}
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {!previewUrl ? (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors sm:p-10"
          style={
            isDragging
              ? {
                  borderColor: 'var(--accent-primary)',
                  backgroundColor: 'var(--accent-soft)',
                }
              : {
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-inset)',
                }
          }
        >
          <div
            className="flex h-12 w-12 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--accent-primary)',
            }}
          >
            <UploadCloud className="h-6 w-6" />
          </div>
          <h4 className="mt-3.5 text-sm font-semibold text-[var(--text-primary)]">
            {acceptMode === 'both'
              ? 'Drag & drop vehicle image or video here'
              : 'Drag & drop vehicle image here'}
          </h4>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Images: <span className="font-mono font-medium">JPG, JPEG, PNG</span> (max 10 MB)
            {acceptMode === 'both' && (
              <>
                {' · '}Videos: <span className="font-mono font-medium">MP4, WEBM, MOV, AVI</span> (max 120 MB)
              </>
            )}
          </p>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="btn-primary mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
          >
            {acceptMode === 'both' ? (
              <Film className="h-4 w-4" />
            ) : (
              <FileImage className="h-4 w-4" />
            )}
            Browse Files
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
          <div
            className="relative flex max-h-80 items-center justify-center overflow-hidden p-2"
            style={{ backgroundColor: 'var(--bg-frame)' }}
          >
            {mediaKind === 'video' ? (
              <video
                ref={videoRef}
                src={previewUrl}
                controls
                playsInline
                className="max-h-76 w-full rounded-lg object-contain"
              />
            ) : (
              <img
                src={previewUrl}
                alt="Selected vehicle preview"
                className="max-h-76 w-auto max-w-full rounded-lg object-contain"
              />
            )}

            {isUploading && (
              <div
                className="absolute inset-0 flex items-end justify-center p-3"
                style={{ backgroundColor: 'rgba(20, 22, 19, 0.5)' }}
              >
                <div className="surface-card flex items-center gap-2 px-3.5 py-1.5 font-mono text-xs text-[var(--text-primary)]">
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    style={{ color: 'var(--accent-primary)' }}
                  />
                  <span>
                    {uploadProgress > 0 && uploadProgress < 100
                      ? `Uploading ${uploadProgress}%...`
                      : 'Processing media...'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {isUploading && (
            <div className="h-1.5 w-full bg-[var(--bg-inset)]">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${Math.max(8, uploadProgress)}%`,
                  backgroundColor: 'var(--accent-primary)',
                }}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {file?.name || (mediaKind === 'video' ? 'vehicle-video.mp4' : 'vehicle-image.jpg')}
              </p>
              <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                {mediaKind === 'video' ? 'Video Clip' : 'Image'} ·{' '}
                {file ? formatFileSize(file.size) : ''}
                {dimensions ? ` · ${dimensions.width}×${dimensions.height}px` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {mediaKind === 'video' && onCaptureVideoFrame && (
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={onCaptureVideoFrame}
                  className="btn-forest inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                >
                  <ScanLine className="h-3.5 w-3.5" />
                  Capture Frame
                </button>
              )}
              <button
                type="button"
                disabled={isUploading}
                onClick={() => inputRef.current?.click()}
                className="btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Replace
              </button>
              <button
                type="button"
                disabled={isUploading}
                onClick={onRemove}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--status-alert-bg)',
                  border: '1px solid var(--status-alert-border)',
                  color: 'var(--status-alert-text)',
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--status-alert-bg)',
            border: '1px solid var(--status-alert-border)',
            color: 'var(--status-alert-text)',
          }}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

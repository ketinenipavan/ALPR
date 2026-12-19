import { useEffect, useState } from 'react';
import { Car, Check, Clock, Copy, Cpu, Crosshair, ScanText } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { cropPlateFromImage } from '../../utils/imageValidation';
import { formatConfidence, formatProcessingTime } from '../../utils/formatters';
import type { DetectionOutput } from '../../types/alpr';

interface DetectionResultProps {
  result: DetectionOutput | null;
  originalImageUrl: string | null;
}

export default function DetectionResult({ result, originalImageUrl }: DetectionResultProps) {
  const [naturalDims, setNaturalDims] = useState({ width: 0, height: 0 });
  const [croppedPlateUrl, setCroppedPlateUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setCroppedPlateUrl(null);

    if (!result) return undefined;

    async function buildCrop() {
      let rawCrop = result?.plate_image || null;
      if (!rawCrop && originalImageUrl && result?.bounding_box) {
        rawCrop = await cropPlateFromImage(originalImageUrl, result.bounding_box);
      }
      if (active && rawCrop) {
        setCroppedPlateUrl(rawCrop);
      }
    }

    buildCrop();
    return () => {
      active = false;
    };
  }, [result, originalImageUrl]);

  if (!result) {
    return (
      <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-inset)] p-8 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
          <ScanText className="h-5 w-5" />
        </div>
        <h4 className="mt-3.5 text-sm font-semibold text-[var(--text-primary)]">
          No Detection Result
        </h4>
        <p className="mt-1 max-w-xs text-xs text-[var(--text-secondary)]">
          Upload vehicle media or capture a camera frame and start detection to inspect plate extraction output.
        </p>
      </div>
    );
  }

  const bbox = result.bounding_box;
  const hasValidBox =
    bbox &&
    naturalDims.width > 0 &&
    naturalDims.height > 0 &&
    bbox.width > 0 &&
    bbox.height > 0;

  const boxStyle = hasValidBox
    ? {
        left: `${(bbox.x / naturalDims.width) * 100}%`,
        top: `${(bbox.y / naturalDims.height) * 100}%`,
        width: `${(bbox.width / naturalDims.width) * 100}%`,
        height: `${(bbox.height / naturalDims.height) * 100}%`,
      }
    : null;

  const confidenceNum = Number(result.confidence ?? 0);
  const plateDisplay = result.plate_number || 'UNREADABLE';
  const boxBorderColor =
    result.status === 'Failed' || confidenceNum < 75
      ? '#C56B62'
      : confidenceNum >= 90
      ? '#405A45'
      : '#D6A04A';

  const handleCopyPlate = async () => {
    if (!plateDisplay || plateDisplay === 'UNREADABLE') return;
    try {
      await navigator.clipboard.writeText(plateDisplay);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
          <span className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
            <Crosshair className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
            Bounding Box Visualization
          </span>
          {bbox && (
            <span className="font-mono text-[11px] text-[var(--text-secondary)]">
              ROI ({bbox.x}, {bbox.y}, {bbox.width}×{bbox.height})
            </span>
          )}
        </div>

        <div
          className="flex items-center justify-center p-2"
          style={{ backgroundColor: 'var(--bg-frame)' }}
        >
          {originalImageUrl ? (
            <div className="relative inline-block max-h-72 overflow-hidden">
              <img
                src={originalImageUrl}
                alt="Analyzed vehicle frame"
                onLoad={(e) => {
                  setNaturalDims({
                    width: e.currentTarget.naturalWidth,
                    height: e.currentTarget.naturalHeight,
                  });
                }}
                className="block max-h-72 w-auto max-w-full rounded-lg object-contain"
              />
              {boxStyle && (
                <div
                  style={{ ...boxStyle, borderColor: boxBorderColor }}
                  className="pointer-events-none absolute rounded-lg border-2"
                >
                  <span
                    style={{ backgroundColor: boxBorderColor }}
                    className="absolute -top-5 left-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold whitespace-nowrap text-white"
                  >
                    {plateDisplay} · {formatConfidence(confidenceNum)}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <p className="py-10 text-xs text-[#A9ABA1]">Source frame unavailable</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="surface-inset p-3.5">
          <p className="text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
            Recognized License Plate
          </p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <div
              className="plate-readout rounded-xl border px-3.5 py-1.5 text-lg font-bold"
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: '#252824',
                color: '#252824',
              }}
            >
              {plateDisplay}
            </div>

            {plateDisplay !== 'UNREADABLE' && (
              <button
                type="button"
                onClick={handleCopyPlate}
                className="btn-outline p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                title="Copy license plate"
                aria-label="Copy license plate"
              >
                {copied ? (
                  <Check className="h-4 w-4" style={{ color: 'var(--status-auth-text)' }} />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            )}
          </div>
          <div className="mt-2.5">
            <StatusBadge status={result.status || 'Recognized'} />
          </div>
        </div>

        <div className="surface-inset p-3.5">
          <p className="text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
            Extracted Plate Crop
          </p>
          <div
            className="mt-2 flex h-16 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] p-1.5"
            style={{ backgroundColor: 'var(--bg-frame)' }}
          >
            {croppedPlateUrl ? (
              <img
                src={croppedPlateUrl}
                alt="Cropped license plate"
                className="max-h-full max-w-full rounded-md object-contain"
              />
            ) : (
              <span className="text-xs text-[#A9ABA1]">No plate crop available</span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="surface-inset p-3.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Confidence</span>
            <Cpu className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
          </div>
          <p className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
            {formatConfidence(confidenceNum)}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.min(100, Math.max(0, confidenceNum))}%`,
                backgroundColor: boxBorderColor,
              }}
            />
          </div>
        </div>

        <div className="surface-inset p-3.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Processing Time</span>
            <Clock className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
          </div>
          <p className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
            {formatProcessingTime(result.processing_time)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">Inference duration</p>
        </div>

        <div className="surface-inset p-3.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Vehicle Type</span>
            <Car className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
          </div>
          <p className="mt-1 text-lg font-bold text-[var(--text-primary)]">
            {result.vehicle_type || 'Unknown'}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">Classified category</p>
        </div>
      </div>
    </div>
  );
}

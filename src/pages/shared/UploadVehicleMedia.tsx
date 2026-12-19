import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Film,
  Image as ImageIcon,
  Loader2,
  Send,
  UploadCloud,
} from 'lucide-react';
import AlertBanner, { type AlertVariant } from '../../components/common/AlertBanner';
import StatusBadge from '../../components/common/StatusBadge';
import DetectionResult from '../../components/detection/DetectionResult';
import ImageUploader from '../../components/detection/ImageUploader';
import RecognizedVehicleForm from '../../components/detection/RecognizedVehicleForm';
import { CHECKPOINT_GATES } from '../../data/demoData';
import { useAppContext } from '../../context/AppContext';
import { runPlateDetection, runVideoPlateDetection } from '../../services/detectionService';
import {
  captureVideoFrame,
  getImageDimensions,
  validateMediaFile,
} from '../../utils/imageValidation';
import { formatConfidence } from '../../utils/formatters';
import type { DetectionOutput } from '../../types/alpr';

export default function UploadVehicleMedia() {
  const { recordDetectionResult, addNotification } = useAppContext();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mediaKind, setMediaKind] = useState<'image' | 'video'>('image');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultFrameUrl, setResultFrameUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [selectedGate, setSelectedGate] = useState(CHECKPOINT_GATES[0].id);

  const [validationError, setValidationError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submissionNotice, setSubmissionNotice] = useState<{
    variant: AlertVariant;
    title: string;
    message: string;
  } | null>(null);
  const [detectionResult, setDetectionResult] = useState<DetectionOutput | null>(null);
  const [videoResults, setVideoResults] = useState<DetectionOutput[]>([]);
  const [showManualEntry, setShowManualEntry] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileSelect = async (file: File) => {
    const check = validateMediaFile(file, 'both');
    if (!check.valid || !check.kind) {
      const msg = check.error || 'Invalid file selection.';
      setValidationError(msg);
      setSubmissionNotice({
        variant: 'error',
        title: 'Invalid File Selection',
        message: msg,
      });
      return;
    }

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    const objUrl = URL.createObjectURL(file);
    setValidationError('');
    setSubmissionNotice(null);
    setDetectionResult(null);
    setVideoResults([]);
    setShowManualEntry(false);
    setUploadProgress(0);
    setSelectedFile(file);
    setMediaKind(check.kind);
    setPreviewUrl(objUrl);

    if (check.kind === 'image') {
      setResultFrameUrl(objUrl);
      const dims = await getImageDimensions(objUrl);
      setDimensions(dims);
    } else {
      setResultFrameUrl(null);
      setDimensions(null);
    }
  };

  const handleRemove = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setMediaKind('image');
    setPreviewUrl(null);
    setResultFrameUrl(null);
    setDimensions(null);
    setValidationError('');
    setSubmissionNotice(null);
    setDetectionResult(null);
    setVideoResults([]);
    setShowManualEntry(false);
    setUploadProgress(0);
  };

  const submitImageFile = async (
    imageFile: File,
    frameUrl: string | null,
    sourceLabel = 'Image Upload'
  ) => {
    setIsUploading(true);
    setUploadProgress(0);
    setSubmissionNotice(null);
    setDetectionResult(null);

    const gateObj = CHECKPOINT_GATES.find((g) => g.id === selectedGate) || CHECKPOINT_GATES[0];

    const response = await runPlateDetection({
      imageFile,
      cameraId: gateObj.cameraId,
      sourceType: sourceLabel,
      onUploadProgress: (pct) => setUploadProgress(pct),
    });

    setIsUploading(false);

    if (!response.ok || !response.result) {
      const msg = response.unavailable
        ? 'Detection server is not connected. You can still enter the recognized plate details manually below to save them to Vehicle Records.'
        : response.error || 'Upload failed.';
      setSubmissionNotice({
        variant: 'warning',
        title: response.unavailable ? 'Detection Service Unavailable' : 'Upload Failed',
        message: msg,
      });
      if (response.unavailable) {
        setShowManualEntry(true);
      }
      return;
    }

    setUploadProgress(100);
    setResultFrameUrl(frameUrl);
    setDetectionResult(response.result);
    recordDetectionResult(response.result, frameUrl, {
      camera: gateObj.name,
      sourceType: sourceLabel,
    });

    const successMsg = `Processed successfully: ${response.result.plate_number} (${response.result.confidence.toFixed(1)}%).`;
    setSubmissionNotice({
      variant: 'success',
      title: 'Plate Detection Completed',
      message: successMsg,
    });
    addNotification({
      title: 'Media Processed',
      message: successMsg,
      type: 'success',
    });
  };

  const handleCaptureVideoFrame = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    const captured = await captureVideoFrame(vid, `video-frame-${Date.now()}.jpg`);
    if (!captured) {
      setValidationError('Play or pause the video on a visible frame before capturing.');
      return;
    }
    setResultFrameUrl(captured.dataUrl);
    await submitImageFile(captured.file, captured.dataUrl, 'Video Frame');
  };

  const handleSubmitForDetection = async () => {
    if (!selectedFile) {
      setValidationError('Select an image or video file before submitting.');
      return;
    }

    if (mediaKind === 'image') {
      await submitImageFile(selectedFile, previewUrl, 'Image Upload');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setSubmissionNotice(null);
    setVideoResults([]);
    setDetectionResult(null);

    const gateObj = CHECKPOINT_GATES.find((g) => g.id === selectedGate) || CHECKPOINT_GATES[0];

    const response = await runVideoPlateDetection({
      videoFile: selectedFile,
      cameraId: gateObj.cameraId,
      onUploadProgress: (pct) => setUploadProgress(pct),
    });

    setIsUploading(false);

    if (!response.ok || !response.results) {
      const msg = response.unavailable
        ? 'Detection server is not connected. Pause on any vehicle frame and click Capture Frame or enter the plate details manually below.'
        : response.error || 'Video upload failed.';
      setSubmissionNotice({
        variant: 'warning',
        title: response.unavailable ? 'Video Detection Service Unavailable' : 'Video Upload Failed',
        message: msg,
      });
      if (response.unavailable) {
        setShowManualEntry(true);
      }
      return;
    }

    setUploadProgress(100);
    setVideoResults(response.results);
    const firstRecognized =
      response.results.find((r) => r.status === 'Recognized') || response.results[0];
    if (firstRecognized) {
      setDetectionResult(firstRecognized);
    }

    response.results.forEach((item) => {
      recordDetectionResult(item, resultFrameUrl || previewUrl, {
        camera: gateObj.name,
        sourceType: 'Video Upload',
      });
    });

    setSubmissionNotice({
      variant: 'success',
      title: 'Video Processing Completed',
      message: `Extracted ${response.results.length} detection event(s) from the uploaded video.`,
    });
  };

  const isPlateRecognized = Boolean(
    detectionResult &&
      detectionResult.status === 'Recognized' &&
      detectionResult.plate_number &&
      detectionResult.plate_number !== 'UNREADABLE'
  );

  return (
    <div className="space-y-6">
      <div className="surface-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
              color: 'var(--accent-primary)',
            }}
          >
            <UploadCloud className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Upload Vehicle Image or Video
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Supports JPG, JPEG, PNG images and MP4, WEBM, MOV, AVI video clips
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span className="surface-inset inline-flex items-center gap-1.5 px-3 py-1.5">
            <ImageIcon className="h-3.5 w-3.5" /> Image
          </span>
          <span className="surface-inset inline-flex items-center gap-1.5 px-3 py-1.5">
            <Film className="h-3.5 w-3.5" /> Video
          </span>
        </div>
      </div>

      {submissionNotice && (
        <AlertBanner
          variant={submissionNotice.variant}
          title={submissionNotice.title}
          message={submissionNotice.message}
        />
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="surface-card space-y-4 p-5 xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                Select Vehicle Media
              </h4>
              <p className="text-xs text-[var(--text-secondary)]">
                Drag and drop an image or video, or browse files
              </p>
            </div>

            <select
              value={selectedGate}
              onChange={(e) => setSelectedGate(e.target.value)}
              className="control-input px-3 py-1.5 font-mono text-xs"
              aria-label="Associated checkpoint gate"
            >
              {CHECKPOINT_GATES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <ImageUploader
            file={selectedFile}
            mediaKind={mediaKind}
            acceptMode="both"
            previewUrl={previewUrl}
            dimensions={dimensions}
            videoRef={videoRef}
            error={validationError}
            isUploading={isUploading}
            uploadProgress={uploadProgress}
            onFileSelect={handleFileSelect}
            onCaptureVideoFrame={mediaKind === 'video' ? handleCaptureVideoFrame : undefined}
            onRemove={handleRemove}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
            <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
              {selectedFile ? (
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="h-3.5 w-3.5"
                    style={{ color: 'var(--status-auth-text)' }}
                  />
                  Ready ({mediaKind === 'video' ? 'Video' : 'Image'})
                </span>
              ) : (
                <span>No file selected</span>
              )}

              {selectedFile && !isPlateRecognized && (
                <button
                  type="button"
                  onClick={() => setShowManualEntry((v) => !v)}
                  className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {showManualEntry ? 'Hide Entry Form' : 'Enter Plate Details'}
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={!selectedFile || isUploading}
              onClick={handleSubmitForDetection}
              className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading ({uploadProgress}%)
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  {mediaKind === 'video' ? 'Submit Video for Detection' : 'Submit for Detection'}
                </>
              )}
            </button>
          </div>

          {videoResults.length > 0 && (
            <div className="surface-inset space-y-2 p-3.5">
              <p className="text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                Video Detections ({videoResults.length})
              </p>
              <div className="divide-y divide-[var(--border-subtle)]">
                {videoResults.map((item, idx) => (
                  <button
                    key={`${item.plate_number}-${idx}`}
                    type="button"
                    onClick={() => setDetectionResult(item)}
                    className="flex w-full items-center justify-between gap-2 py-2 text-left text-xs hover:opacity-80"
                  >
                    <span className="font-mono text-[var(--text-secondary)]">{item.timestamp}</span>
                    <span className="plate-readout font-bold text-[var(--text-primary)]">
                      {item.plate_number}
                    </span>
                    <span className="font-mono text-[var(--text-secondary)]">
                      {formatConfidence(item.confidence)}
                    </span>
                    <StatusBadge status={item.status} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="surface-card space-y-4 p-5 xl:col-span-6">
          <div className="border-b border-[var(--border-subtle)] pb-3">
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">Detection Output</h4>
            <p className="text-xs text-[var(--text-secondary)]">
              Recognized license plate, vehicle type, confidence, and bounding box
            </p>
          </div>

          <DetectionResult result={detectionResult} originalImageUrl={resultFrameUrl} />
        </div>
      </div>

      {(isPlateRecognized || showManualEntry) && (
        <RecognizedVehicleForm
          recognizedPlate={detectionResult?.plate_number || ''}
          detectedVehicleType={detectionResult?.vehicle_type || 'Car'}
          confidence={detectionResult?.confidence ?? null}
          defaultGateId={selectedGate}
          snapshotUrl={resultFrameUrl}
        />
      )}
    </div>
  );
}

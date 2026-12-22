import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Edit3,
  Film,
  Image as ImageIcon,
  Loader2,
  Play,
  RotateCcw,
  ScanLine,
  UploadCloud,
  VideoOff,
  WifiOff,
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

export default function LicensePlateDetection() {
  const { recordDetectionResult, addNotification } = useAppContext();

  const [entryMode, setEntryMode] = useState<'upload' | 'camera'>('upload');
  const [selectedGate, setSelectedGate] = useState(CHECKPOINT_GATES[0].id);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mediaKind, setMediaKind] = useState<'image' | 'video'>('image');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultFrameUrl, setResultFrameUrl] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState<{ width: number; height: number } | null>(null);
  const [validationError, setValidationError] = useState('');

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const uploadVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [processingStatus, setProcessingStatus] = useState<string>('Idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [detectionResult, setDetectionResult] = useState<DetectionOutput | null>(null);
  const [videoResults, setVideoResults] = useState<DetectionOutput[]>([]);
  const [submissionNotice, setSubmissionNotice] = useState<{
    variant: AlertVariant;
    title: string;
    message: string;
  } | null>(null);
  const [backendError, setBackendError] = useState<{ unavailable?: boolean; message: string } | null>(
    null
  );
  const [showManualEntry, setShowManualEntry] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [previewUrl]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Browser camera capture is not supported. Use Upload Media instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (cameraVideoRef.current) {
        cameraVideoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      setCameraError('Camera access denied or unavailable. Switch to Upload Media.');
      setCameraActive(false);
    }
  };

  const handleModeChange = (mode: 'upload' | 'camera') => {
    setEntryMode(mode);
    setCameraError('');
    setValidationError('');
    if (mode !== 'camera') {
      stopCamera();
    }
  };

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
    setBackendError(null);
    setDetectionResult(null);
    setVideoResults([]);
    setShowManualEntry(false);
    setProcessingStatus('Idle');
    setUploadProgress(0);
    setSelectedFile(file);
    setMediaKind(check.kind);
    setPreviewUrl(objUrl);

    if (check.kind === 'image') {
      setResultFrameUrl(objUrl);
      const dims = await getImageDimensions(objUrl);
      setImageDims(dims);
    } else {
      setResultFrameUrl(null);
      setImageDims(null);
    }
  };

  const handleCaptureCameraFrame = async () => {
    if (!cameraVideoRef.current) return;
    const captured = await captureVideoFrame(cameraVideoRef.current, `camera-${Date.now()}.jpg`);
    if (!captured) {
      setCameraError('Camera stream is not ready yet.');
      return;
    }
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(captured.file);
    setMediaKind('image');
    setPreviewUrl(captured.dataUrl);
    setResultFrameUrl(captured.dataUrl);
    setImageDims({ width: captured.width, height: captured.height });
    setDetectionResult(null);
    setVideoResults([]);
    setSubmissionNotice(null);
    setShowManualEntry(false);
    setBackendError(null);
    setProcessingStatus('Idle');
  };

  const handleReset = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setMediaKind('image');
    setPreviewUrl(null);
    setResultFrameUrl(null);
    setImageDims(null);
    setValidationError('');
    setSubmissionNotice(null);
    setBackendError(null);
    setDetectionResult(null);
    setVideoResults([]);
    setShowManualEntry(false);
    setProcessingStatus('Idle');
    setUploadProgress(0);
  };

  const submitImageFile = async (
    imageFile: File,
    frameUrl: string | null,
    sourceLabel: string
  ) => {
    setProcessingStatus('Processing');
    setUploadProgress(0);
    setSubmissionNotice(null);
    setBackendError(null);
    setDetectionResult(null);

    const gateObj = CHECKPOINT_GATES.find((g) => g.id === selectedGate) || CHECKPOINT_GATES[0];

    const response = await runPlateDetection({
      imageFile,
      cameraId: gateObj.cameraId,
      sourceType: sourceLabel,
      onUploadProgress: (pct) => setUploadProgress(pct),
    });

    if (!response.ok || !response.result) {
      setProcessingStatus(response.unavailable ? 'Unavailable' : 'Failed');
      setBackendError({
        unavailable: response.unavailable,
        message: response.error || 'Detection failed.',
      });
      if (response.unavailable) {
        setShowManualEntry(true);
      }
      addNotification({
        title: response.unavailable ? 'Detection Service Unavailable' : 'Detection Error',
        message: response.error || 'Detection failed.',
        type: 'warning',
      });
      return;
    }

    setUploadProgress(100);
    setDetectionResult(response.result);
    setResultFrameUrl(frameUrl);
    setProcessingStatus(response.result.status === 'Recognized' ? 'Completed' : 'Failed');

    recordDetectionResult(response.result, frameUrl, {
      camera: gateObj.name,
      sourceType: sourceLabel,
    });

    const msg = `${response.result.plate_number} (${response.result.status}) at ${response.result.confidence.toFixed(1)}% confidence.`;
    setSubmissionNotice({
      variant: response.result.status === 'Recognized' ? 'success' : 'warning',
      title: 'Plate Detection Completed',
      message: msg,
    });
    addNotification({
      title: 'Plate Detection Completed',
      message: msg,
      type: response.result.status === 'Recognized' ? 'success' : 'warning',
    });
  };

  const handleCaptureVideoFrame = async () => {
    const vid = uploadVideoRef.current;
    if (!vid) return;
    const captured = await captureVideoFrame(vid, `video-frame-${Date.now()}.jpg`);
    if (!captured) {
      setValidationError('Play or pause the video on a visible frame before capturing.');
      return;
    }
    setValidationError('');
    setResultFrameUrl(captured.dataUrl);
    await submitImageFile(captured.file, captured.dataUrl, 'Video Frame');
  };

  const handleStartDetection = async () => {
    if (!selectedFile) {
      setValidationError(
        'Upload an image or video, or capture a camera frame before starting detection.'
      );
      return;
    }

    if (mediaKind === 'image') {
      await submitImageFile(
        selectedFile,
        previewUrl,
        entryMode === 'camera' ? 'Camera Capture' : 'Image Upload'
      );
      return;
    }

    setProcessingStatus('Processing');
    setUploadProgress(0);
    setSubmissionNotice(null);
    setBackendError(null);
    setVideoResults([]);
    setDetectionResult(null);

    const gateObj = CHECKPOINT_GATES.find((g) => g.id === selectedGate) || CHECKPOINT_GATES[0];

    const response = await runVideoPlateDetection({
      videoFile: selectedFile,
      cameraId: gateObj.cameraId,
      onUploadProgress: (pct) => setUploadProgress(pct),
    });

    if (!response.ok || !response.results) {
      const msg = response.unavailable
        ? 'Automated video processing is temporarily unavailable. Pause on any vehicle frame and click Capture Frame, or enter the plate details manually below.'
        : response.error || 'Video upload failed.';
      setProcessingStatus(response.unavailable ? 'Unavailable' : 'Failed');
      setBackendError({
        unavailable: response.unavailable,
        message: msg,
      });
      if (response.unavailable) {
        setShowManualEntry(true);
      }
      addNotification({
        title: response.unavailable ? 'Video Detection Service Unavailable' : 'Video Upload Failed',
        message: msg,
        type: 'warning',
      });
      return;
    }

    setUploadProgress(100);
    setProcessingStatus('Completed');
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

    const msg = `Extracted ${response.results.length} detection event(s) from the uploaded video.`;
    setSubmissionNotice({
      variant: 'success',
      title: 'Video Processing Completed',
      message: msg,
    });
    addNotification({
      title: 'Video Processing Completed',
      message: msg,
      type: 'success',
    });
  };

  const isPlateRecognized = Boolean(
    detectionResult &&
      detectionResult.status === 'Recognized' &&
      detectionResult.plate_number &&
      detectionResult.plate_number !== 'UNREADABLE'
  );

  const isProcessing = processingStatus === 'Processing';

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
            <ScanLine className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              License Plate Detection &amp; Vehicle Media
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Upload images (JPG, PNG), videos (MP4, WEBM, MOV, AVI), or capture a live camera frame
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
          <span className="surface-inset inline-flex items-center gap-1.5 px-3 py-1.5">
            <Camera className="h-3.5 w-3.5" /> Camera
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
        <div className="surface-card space-y-5 p-5 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                1. Upload Media or Capture Frame
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Choose file upload or live camera input
              </p>
            </div>

            <select
              value={selectedGate}
              onChange={(e) => setSelectedGate(e.target.value)}
              className="control-input px-3 py-1.5 font-mono text-xs"
              aria-label="Select checkpoint lane"
            >
              {CHECKPOINT_GATES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.id} · {g.cameraId}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1">
            <button
              type="button"
              onClick={() => handleModeChange('upload')}
              className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition"
              style={
                entryMode === 'upload'
                  ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Upload Media
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('camera')}
              className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition"
              style={
                entryMode === 'camera'
                  ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <Camera className="h-3.5 w-3.5" />
              Camera Capture
            </button>
          </div>

          {entryMode === 'upload' ? (
            <ImageUploader
              file={selectedFile}
              mediaKind={mediaKind}
              acceptMode="both"
              previewUrl={previewUrl}
              dimensions={imageDims}
              videoRef={uploadVideoRef}
              error={validationError}
              isUploading={isProcessing}
              uploadProgress={uploadProgress}
              onFileSelect={handleFileSelect}
              onCaptureVideoFrame={mediaKind === 'video' ? handleCaptureVideoFrame : undefined}
              onRemove={handleReset}
            />
          ) : (
            <div className="space-y-3">
              <div
                className="overflow-hidden rounded-xl border border-[var(--border-subtle)]"
                style={{ backgroundColor: 'var(--bg-frame)' }}
              >
                {cameraActive ? (
                  <video
                    ref={cameraVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="aspect-video w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-video flex-col items-center justify-center p-6 text-center text-[#D5D4CD]">
                    <VideoOff className="h-8 w-8 text-[#8E9086]" />
                    <p className="mt-2 text-xs font-medium">Camera stream inactive</p>
                    <p className="mt-1 text-[11px] text-[#A9ABA1]">
                      Enable your workstation camera to capture a live frame.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="btn-outline inline-flex flex-1 items-center justify-center gap-2 px-3 py-2 text-xs font-semibold"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Enable Camera
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleCaptureCameraFrame}
                      className="btn-primary inline-flex flex-1 items-center justify-center gap-2 px-3 py-2 text-xs font-semibold"
                    >
                      <ScanLine className="h-3.5 w-3.5" />
                      Capture Frame
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="btn-outline px-3 py-2 text-xs font-medium"
                    >
                      Stop
                    </button>
                  </>
                )}
              </div>

              {cameraError && <AlertBanner variant="error" message={cameraError} />}

              {previewUrl && mediaKind === 'image' && (
                <div className="surface-inset p-3">
                  <p className="mb-2 text-[11px] font-semibold text-[var(--text-secondary)] uppercase">
                    Captured Frame Preview
                  </p>
                  <img
                    src={previewUrl}
                    alt="Captured camera preview"
                    className="max-h-40 w-full rounded-lg object-contain"
                    style={{ backgroundColor: 'var(--bg-frame)' }}
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              disabled={isProcessing || !selectedFile}
              onClick={handleStartDetection}
              className="btn-primary inline-flex flex-1 items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {uploadProgress > 0 ? `Analyzing (${uploadProgress}%)...` : 'Analyzing...'}
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  {mediaKind === 'video' ? 'Detect Plates in Video' : 'Start Detection'}
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isProcessing || (!selectedFile && !detectionResult)}
              onClick={handleReset}
              className="btn-outline inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          {!isPlateRecognized && (
            <button
              type="button"
              onClick={() => setShowManualEntry((v) => !v)}
              className="btn-outline inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium"
            >
              <Edit3 className="h-3.5 w-3.5" />
              {showManualEntry ? 'Hide Vehicle Details Form' : 'Log Recognized Plate Details Manually'}
            </button>
          )}
        </div>

        <div className="surface-card space-y-4 p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                2. Recognition Output
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                License plate, vehicle type, confidence, processing time &amp; bounding box
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[var(--text-secondary)]">Status:</span>
              <StatusBadge status={processingStatus} />
            </div>
          </div>

          {backendError ? (
            <div
              role="alert"
              className="rounded-xl p-5 text-xs"
              style={{
                backgroundColor: 'var(--status-alert-bg)',
                border: '1px solid var(--status-alert-border)',
                color: 'var(--status-alert-text)',
              }}
            >
              <div className="flex items-start gap-3">
                <WifiOff className="mt-0.5 h-5 w-5 shrink-0" />
                <div className="space-y-1.5">
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                    {backendError.unavailable
                      ? 'Detection Service Unavailable'
                      : 'Detection Request Failed'}
                  </h4>
                  <p className="leading-relaxed text-[var(--text-primary)]">
                    {backendError.message}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Retry when automated recognition is available, or enter the visible plate number in the form below to store vehicle details in Vehicle Records.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <DetectionResult result={detectionResult} originalImageUrl={resultFrameUrl} />
          )}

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

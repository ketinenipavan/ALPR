import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Edit3,
  Image as ImageIcon,
  Loader2,
  Play,
  RotateCcw,
  ScanLine,
  VideoOff,
  WifiOff,
} from 'lucide-react';
import AlertBanner from '../../components/common/AlertBanner';
import StatusBadge from '../../components/common/StatusBadge';
import DetectionResult from '../../components/detection/DetectionResult';
import ImageUploader from '../../components/detection/ImageUploader';
import RecognizedVehicleForm from '../../components/detection/RecognizedVehicleForm';
import { CHECKPOINT_GATES } from '../../data/demoData';
import { useAppContext } from '../../context/AppContext';
import { runPlateDetection } from '../../services/detectionService';
import {
  captureVideoFrame,
  getImageDimensions,
  validateImageFile,
} from '../../utils/imageValidation';
import type { DetectionOutput } from '../../types/alpr';

export default function LicensePlateDetection() {
  const { recordDetectionResult, addNotification } = useAppContext();

  const [entryMode, setEntryMode] = useState<'image' | 'camera'>('image');
  const [selectedGate, setSelectedGate] = useState(CHECKPOINT_GATES[0].id);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState<{ width: number; height: number } | null>(null);
  const [validationError, setValidationError] = useState('');

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [processingStatus, setProcessingStatus] = useState<string>('Idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [detectionResult, setDetectionResult] = useState<DetectionOutput | null>(null);
  const [resultImageUrl, setResultImageUrl] = useState<string | null>(null);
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
      setCameraError('Browser camera capture is not supported. Use Image Upload instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      setCameraError('Camera access denied or unavailable. Switch to Image Upload.');
      setCameraActive(false);
    }
  };

  const handleModeChange = (mode: 'image' | 'camera') => {
    setEntryMode(mode);
    setCameraError('');
    setValidationError('');
    if (mode !== 'camera') {
      stopCamera();
    }
  };

  const handleFileSelect = async (file: File) => {
    const check = validateImageFile(file);
    if (!check.valid) {
      setValidationError(check.error || 'Invalid image file.');
      return;
    }
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    const objUrl = URL.createObjectURL(file);
    setValidationError('');
    setBackendError(null);
    setDetectionResult(null);
    setShowManualEntry(false);
    setProcessingStatus('Idle');
    setSelectedFile(file);
    setPreviewUrl(objUrl);
    setResultImageUrl(objUrl);
    const dims = await getImageDimensions(objUrl);
    setImageDims(dims);
  };

  const handleCaptureFrame = async () => {
    if (!videoRef.current) return;
    const captured = await captureVideoFrame(videoRef.current, `camera-${Date.now()}.jpg`);
    if (!captured) {
      setCameraError('Camera stream is not ready yet.');
      return;
    }
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(captured.file);
    setPreviewUrl(captured.dataUrl);
    setResultImageUrl(captured.dataUrl);
    setImageDims({ width: captured.width, height: captured.height });
    setDetectionResult(null);
    setShowManualEntry(false);
    setBackendError(null);
    setProcessingStatus('Idle');
  };

  const handleReset = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setResultImageUrl(null);
    setImageDims(null);
    setValidationError('');
    setBackendError(null);
    setDetectionResult(null);
    setShowManualEntry(false);
    setProcessingStatus('Idle');
    setUploadProgress(0);
  };

  const handleStartDetection = async () => {
    if (!selectedFile) {
      setValidationError('Upload an image or capture a camera frame before starting detection.');
      return;
    }

    setProcessingStatus('Processing');
    setUploadProgress(0);
    setBackendError(null);
    setDetectionResult(null);

    const gateObj = CHECKPOINT_GATES.find((g) => g.id === selectedGate) || CHECKPOINT_GATES[0];

    const response = await runPlateDetection({
      imageFile: selectedFile,
      cameraId: gateObj.cameraId,
      sourceType: entryMode === 'camera' ? 'Camera Capture' : 'Image Upload',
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

    setDetectionResult(response.result);
    setResultImageUrl(previewUrl);
    setProcessingStatus(response.result.status === 'Recognized' ? 'Completed' : 'Failed');

    recordDetectionResult(response.result, previewUrl, {
      camera: gateObj.name,
      sourceType: entryMode === 'camera' ? 'Camera Capture' : 'Image Upload',
    });

    addNotification({
      title: 'Plate Detection Completed',
      message: `${response.result.plate_number} (${response.result.status}) at ${response.result.confidence.toFixed(1)}% confidence.`,
      type: response.result.status === 'Recognized' ? 'success' : 'warning',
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
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="surface-card space-y-5 p-5 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                1. Capture or Upload Vehicle Image
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Select image input or live camera frame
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
              onClick={() => handleModeChange('image')}
              className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition"
              style={
                entryMode === 'image'
                  ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Image Upload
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

          {entryMode === 'image' ? (
            <ImageUploader
              file={selectedFile}
              mediaKind="image"
              acceptMode="image"
              previewUrl={previewUrl}
              dimensions={imageDims}
              error={validationError}
              isUploading={processingStatus === 'Processing'}
              uploadProgress={uploadProgress}
              onFileSelect={handleFileSelect}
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
                    ref={videoRef}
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
                      onClick={handleCaptureFrame}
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

              {previewUrl && (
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
              disabled={processingStatus === 'Processing' || !selectedFile}
              onClick={handleStartDetection}
              className="btn-primary inline-flex flex-1 items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {processingStatus === 'Processing' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing Plate...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Start Detection
                </>
              )}
            </button>

            <button
              type="button"
              disabled={processingStatus === 'Processing' || (!selectedFile && !detectionResult)}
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
                    Connect the Python ALPR inference backend for automated extraction, or enter the visible plate number in the form below to store vehicle details in Vehicle Records.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <DetectionResult result={detectionResult} originalImageUrl={resultImageUrl} />
          )}
        </div>
      </div>

      {(isPlateRecognized || showManualEntry) && (
        <RecognizedVehicleForm
          recognizedPlate={detectionResult?.plate_number || ''}
          detectedVehicleType={detectionResult?.vehicle_type || 'Car'}
          confidence={detectionResult?.confidence ?? null}
          defaultGateId={selectedGate}
          snapshotUrl={resultImageUrl}
        />
      )}
    </div>
  );
}

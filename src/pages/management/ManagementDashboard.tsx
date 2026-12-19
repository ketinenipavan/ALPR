import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Car,
  CheckCircle2,
  Eye,
  RefreshCw,
  ScanLine,
  Server,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DataTable, { type TableColumn } from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import DetectionResult from '../../components/detection/DetectionResult';
import { useAppContext } from '../../context/AppContext';
import {
  DAILY_TREND_DATA,
  SYSTEM_HEALTH_INFO,
  VEHICLE_CATEGORY_DATA,
} from '../../data/demoData';
import { getChartPalette } from '../../utils/chartTheme';
import { formatConfidence, formatProcessingTime } from '../../utils/formatters';
import type { DetectionRecord } from '../../types/alpr';

export default function ManagementDashboard() {
  const navigate = useNavigate();
  const { dashboardStats, detections, apiHealth, settings } = useAppContext();
  const [selectedRecord, setSelectedRecord] = useState<DetectionRecord | null>(null);

  const chartTheme = getChartPalette(settings.theme);

  const successRate =
    dashboardStats.totalVehicles > 0
      ? ((dashboardStats.recognizedPlates / dashboardStats.totalVehicles) * 100).toFixed(1)
      : '0.0';

  const latestRecords = detections.slice(0, 6);

  const recentColumns: TableColumn<DetectionRecord>[] = [
    {
      key: 'plateNumber',
      label: 'License Plate',
      render: (row) => (
        <span className="plate-readout rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-0.5 text-xs font-bold text-[var(--text-primary)]">
          {row.plateNumber}
        </span>
      ),
    },
    {
      key: 'vehicleType',
      label: 'Category',
      render: (row) => <span className="text-xs text-[var(--text-secondary)]">{row.vehicleType}</span>,
    },
    {
      key: 'camera',
      label: 'Source / Lane',
      render: (row) => <span className="text-xs text-[var(--text-secondary)]">{row.camera}</span>,
    },
    {
      key: 'timestamp',
      label: 'Detected At',
      render: (row) => (
        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {row.date} {row.time}
        </span>
      ),
    },
    {
      key: 'confidence',
      label: 'Confidence',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
          {formatConfidence(row.confidence)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'action',
      label: 'Action',
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedRecord(row)}
          className="btn-outline inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium"
        >
          <Eye className="h-3.5 w-3.5" />
          View
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Operations & System Health Header */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: 'var(--accent-secondary-soft)',
              borderColor: 'var(--accent-secondary-border)',
              color: 'var(--status-auth-text)',
            }}
          >
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              ALPR System Operational Overview
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {apiHealth.state === 'online'
                ? `Connected to ${apiHealth.endpoint} · Latency ${apiHealth.latencyMs}ms`
                : `Monitoring ${dashboardStats.totalSavedRecords} vehicle records across active checkpoints`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/management/detection')}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
          >
            <ScanLine className="h-3.5 w-3.5" />
            New Detection
          </button>
          <button
            type="button"
            onClick={() => navigate('/management/analytics')}
            className="btn-outline inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Analytics &amp; Reports
          </button>
        </div>
      </div>

      {/* 4 Required Management KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Vehicle Detections"
          value={dashboardStats.totalVehicles.toLocaleString()}
          icon={Car}
          trend={`${dashboardStats.detectedToday} today`}
          trendDirection="up"
          subtitle="All lanes"
          accent="olive"
        />
        <StatCard
          title="Total Recognized Plates"
          value={dashboardStats.recognizedPlates.toLocaleString()}
          icon={CheckCircle2}
          trend={`${successRate}% accuracy`}
          trendDirection="up"
          subtitle={`Avg conf ${dashboardStats.avgConfidence}%`}
          accent="forest"
        />
        <StatCard
          title="Recognition Failure Count"
          value={dashboardStats.failedAttempts.toLocaleString()}
          icon={XCircle}
          subtitle={`Avg ${formatProcessingTime(dashboardStats.avgProcessingTime)}/img`}
          accent="red"
        />
        <StatCard
          title="Active Operators"
          value={`${dashboardStats.activeOperatorsCount} / ${dashboardStats.totalOperatorsCount}`}
          icon={Users}
          subtitle="Account directory"
          accent="amber"
        />
      </div>

      {/* Daily Detection Statistics + System Health Status */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="surface-card p-5 xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Daily Detection Statistics
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                7-day total captures vs verified plate recognitions
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: chartTheme.accent }}
                />
                Total
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: chartTheme.success }}
                />
                Recognized
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={DAILY_TREND_DATA}
                margin={{ top: 8, right: 10, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis dataKey="label" stroke={chartTheme.axis} fontSize={11} />
                <YAxis stroke={chartTheme.axis} fontSize={11} />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total Detections"
                  stroke={chartTheme.accent}
                  strokeWidth={2}
                  fill={chartTheme.accent}
                  fillOpacity={0.14}
                />
                <Area
                  type="monotone"
                  dataKey="recognized"
                  name="Recognized"
                  stroke={chartTheme.success}
                  strokeWidth={2}
                  fill={chartTheme.success}
                  fillOpacity={0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* System Health Status */}
        <div className="surface-card flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  System Health Status
                </h3>
              </div>
              <StatusBadge status={apiHealth.state === 'online' ? 'Healthy' : 'Offline'} />
            </div>

            <div className="mt-3.5 space-y-2.5 text-xs">
              <div className="surface-inset flex items-center justify-between px-3 py-2">
                <span className="text-[var(--text-secondary)]">Backend API</span>
                <span className="font-mono font-medium text-[var(--text-primary)]">
                  {apiHealth.state === 'online' ? `Online (${apiHealth.latencyMs}ms)` : 'Unreachable'}
                </span>
              </div>
              <div className="surface-inset flex items-center justify-between px-3 py-2">
                <span className="text-[var(--text-secondary)]">Detector Model</span>
                <span className="font-mono font-medium text-[var(--text-primary)]">
                  {SYSTEM_HEALTH_INFO.detectorModel}
                </span>
              </div>
              <div className="surface-inset flex items-center justify-between px-3 py-2">
                <span className="text-[var(--text-secondary)]">OCR Engine</span>
                <span className="font-mono font-medium text-[var(--text-primary)]">
                  {SYSTEM_HEALTH_INFO.ocrModel}
                </span>
              </div>
              <div className="surface-inset flex items-center justify-between px-3 py-2">
                <span className="text-[var(--text-secondary)]">Avg Confidence</span>
                <span className="font-mono font-medium text-[var(--text-primary)]">
                  {dashboardStats.avgConfidence}%
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => apiHealth.refreshHealth()}
            className="btn-outline mt-4 inline-flex w-full items-center justify-center gap-2 px-3 py-2 text-xs font-medium"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${apiHealth.state === 'checking' ? 'animate-spin' : ''}`}
            />
            Check /api/health
          </button>
        </div>
      </div>

      {/* Vehicle Category Distribution + Recognition Accuracy Trends */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Vehicle Category Distribution
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Detected vehicle classes across monitored checkpoints
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={VEHICLE_CATEGORY_DATA}
                margin={{ top: 8, right: 10, left: -14, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis dataKey="category" stroke={chartTheme.axis} fontSize={11} />
                <YAxis stroke={chartTheme.axis} fontSize={11} />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Bar dataKey="count" name="Vehicles" radius={[6, 6, 0, 0]}>
                  {VEHICLE_CATEGORY_DATA.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Recognition Accuracy Trends
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Daily OCR extraction accuracy percentage (%)
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={DAILY_TREND_DATA}
                margin={{ top: 8, right: 10, left: -14, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis dataKey="label" stroke={chartTheme.axis} fontSize={11} />
                <YAxis domain={[88, 100]} stroke={chartTheme.axis} fontSize={11} unit="%" />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="accuracy"
                  name="Accuracy (%)"
                  stroke={chartTheme.success}
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: chartTheme.success }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Detection Activities */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Recent Detection Activities
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Latest vehicle plate reads across all operators and upload endpoints
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/management/history')}
            className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
            style={{ color: 'var(--accent-primary)' }}
          >
            Open Detection History
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <DataTable columns={recentColumns} data={latestRecords} compact />
      </div>

      <Modal
        isOpen={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title={`Detection Record · ${selectedRecord?.plateNumber || ''}`}
        subtitle={
          selectedRecord
            ? `${selectedRecord.id} · ${selectedRecord.date} ${selectedRecord.time} · ${selectedRecord.camera}`
            : ''
        }
      >
        {selectedRecord && (
          <DetectionResult
            originalImageUrl={selectedRecord.imageUrl || null}
            result={{
              success: selectedRecord.status === 'Recognized',
              plate_number: selectedRecord.plateNumber,
              confidence: selectedRecord.confidence,
              processing_time: selectedRecord.processingTime,
              vehicle_type: selectedRecord.vehicleType,
              plate_image: selectedRecord.plateImage || null,
              bounding_box: selectedRecord.boundingBox,
              status: selectedRecord.status,
            }}
          />
        )}
      </Modal>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Car,
  CheckCircle2,
  Eye,
  ScanLine,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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
import { useAuth } from '../../context/AuthContext';
import { useAppContext } from '../../context/AppContext';
import { VEHICLE_CATEGORY_DATA } from '../../data/demoData';
import { getChartPalette } from '../../utils/chartTheme';
import { formatConfidence, getTodayIsoDate } from '../../utils/formatters';
import type { DetectionRecord } from '../../types/alpr';

export default function OperatorDashboard() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { detections, activeUserProfile, settings } = useAppContext();
  const [selectedRecord, setSelectedRecord] = useState<DetectionRecord | null>(null);

  const chartTheme = getChartPalette(settings.theme);

  const myDetections = detections.filter((d) => d.operatorId === session.user?.id);
  const myRecognized = myDetections.filter((d) => d.status === 'Recognized');
  const myFailed = myDetections.filter((d) => d.status !== 'Recognized');
  const myToday = myDetections.filter((d) => d.date === getTodayIsoDate()).length;

  const avgConfidence =
    myDetections.length > 0
      ? Number(
          (
            myDetections.reduce((sum, d) => sum + (Number(d.confidence) || 0), 0) /
            myDetections.length
          ).toFixed(1)
        )
      : 0;

  const dashboardStats = {
    totalVehicles: myDetections.length,
    recognizedPlates: myRecognized.length,
    failedAttempts: myFailed.length,
    detectedToday: myToday,
    avgConfidence,
  };

  const successRate =
    dashboardStats.totalVehicles > 0
      ? ((dashboardStats.recognizedPlates / dashboardStats.totalVehicles) * 100).toFixed(1)
      : '0.0';

  const successDonutData = [
    { name: 'Recognized', value: dashboardStats.recognizedPlates, color: chartTheme.success },
    { name: 'Failed', value: dashboardStats.failedAttempts, color: chartTheme.danger },
  ];

  const latestRecognized = myRecognized.slice(0, 5);

  const latestColumns: TableColumn<DetectionRecord>[] = [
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
      key: 'timestamp',
      label: 'Date & Time',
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
      <div className="surface-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {activeUserProfile.name}&apos;s Workspace
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            <span className="font-mono font-medium text-[var(--text-primary)]">
              {activeUserProfile.id}
            </span>{' '}
            · Assigned Lane: <span className="font-mono">{session.assignedGate}</span> · Run vehicle
            plate recognition and manage your checkpoint logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/operator/detection')}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
          >
            <ScanLine className="h-3.5 w-3.5" />
            License Plate Detection &amp; Media
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Detections"
          value={dashboardStats.totalVehicles.toLocaleString()}
          icon={Car}
          subtitle="Cumulative captures"
          accent="olive"
        />
        <StatCard
          title="Successful Recognitions"
          value={dashboardStats.recognizedPlates.toLocaleString()}
          icon={CheckCircle2}
          trend={`${successRate}% rate`}
          trendDirection="up"
          subtitle={`Avg ${dashboardStats.avgConfidence}% conf`}
          accent="forest"
        />
        <StatCard
          title="Failed Recognitions"
          value={dashboardStats.failedAttempts.toLocaleString()}
          icon={XCircle}
          subtitle="Unreadable / low-clarity"
          accent="red"
        />
        <StatCard
          title="Today's Vehicle Count"
          value={dashboardStats.detectedToday.toLocaleString()}
          icon={CalendarCheck}
          subtitle="Processed today"
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="surface-card flex flex-col justify-between p-5">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Detection Success Rate
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">Recognized vs failed plate reads</p>
          </div>

          <div className="relative my-3 flex h-48 items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={successDonutData}
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={76}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {successDonutData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-xl font-bold text-[var(--text-primary)]">
                {successRate}%
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">Success</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
            <div className="surface-inset px-3 py-2">
              <span className="text-[var(--text-secondary)]">Recognized</span>
              <p
                className="mt-0.5 font-mono text-sm font-bold"
                style={{ color: 'var(--status-auth-text)' }}
              >
                {dashboardStats.recognizedPlates.toLocaleString()}
              </p>
            </div>
            <div className="surface-inset px-3 py-2">
              <span className="text-[var(--text-secondary)]">Failed</span>
              <p
                className="mt-0.5 font-mono text-sm font-bold"
                style={{ color: 'var(--status-alert-text)' }}
              >
                {dashboardStats.failedAttempts.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Vehicle Category Distribution
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">Classified vehicle volume by type</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={VEHICLE_CATEGORY_DATA}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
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
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Recent Detection Activity
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">Latest capture events</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/operator/history')}
              className="text-xs font-medium hover:underline"
              style={{ color: 'var(--accent-primary)' }}
            >
              History
            </button>
          </div>

          <div className="space-y-2.5">
            {detections.slice(0, 5).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedRecord(item)}
                className="surface-inset flex w-full items-center justify-between gap-2.5 px-3 py-2.5 text-left transition hover:border-[var(--border-strong)]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="plate-readout text-xs font-bold text-[var(--text-primary)]">
                      {item.plateNumber}
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      {item.vehicleType}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                    {item.camera}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span
                    className="font-mono text-xs font-semibold"
                    style={{
                      color:
                        item.status === 'Recognized'
                          ? 'var(--status-auth-text)'
                          : 'var(--status-alert-text)',
                    }}
                  >
                    {formatConfidence(item.confidence)}
                  </span>
                  <p className="font-mono text-[10px] text-[var(--text-muted)]">{item.time}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Latest Recognized License Plates
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Most recent verified plates recorded by the ALPR pipeline
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/operator/history')}
            className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
            style={{ color: 'var(--accent-primary)' }}
          >
            View Full History
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <DataTable columns={latestColumns} data={latestRecognized} compact />
      </div>

      <Modal
        isOpen={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title={`Detection Details · ${selectedRecord?.plateNumber || ''}`}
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

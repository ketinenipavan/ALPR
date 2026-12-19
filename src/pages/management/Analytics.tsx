import { useEffect, useMemo, useState } from 'react';
import { CalendarRange, Download, Printer, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppContext } from '../../context/AppContext';
import {
  CONFIDENCE_DISTRIBUTION_DATA,
  DAILY_TREND_DATA,
  MONTHLY_TREND_DATA,
  VEHICLE_CATEGORY_DATA,
  WEEKLY_TREND_DATA,
} from '../../data/demoData';
import { getAnalyticsReports } from '../../services/api';
import { getChartPalette } from '../../utils/chartTheme';
import { exportToCsv } from '../../utils/csvExport';
import type { TrendPoint } from '../../types/alpr';

type TrendGranularity = 'daily' | 'weekly' | 'monthly';

interface RemoteReportsResponse {
  daily?: TrendPoint[];
  weekly?: TrendPoint[];
  monthly?: TrendPoint[];
}

const GRANULARITY_LABELS: Record<TrendGranularity, string> = {
  daily: 'Daily Analysis',
  weekly: 'Weekly Analysis',
  monthly: 'Monthly Analysis',
};

export default function Analytics() {
  const { settings, operators, apiHealth } = useAppContext();
  const chartTheme = getChartPalette(settings.theme);

  const [trendGranularity, setTrendGranularity] = useState<TrendGranularity>('daily');
  const [startDate, setStartDate] = useState('2026-12-12');
  const [endDate, setEndDate] = useState('2026-12-18');
  const [remoteReports, setRemoteReports] = useState<RemoteReportsResponse | null>(null);

  useEffect(() => {
    if (apiHealth.state !== 'online') return;
    let cancelled = false;
    getAnalyticsReports({ granularity: trendGranularity, startDate, endDate })
      .then((res) => {
        if (!cancelled && res) {
          setRemoteReports(res as RemoteReportsResponse);
        }
      })
      .catch(() => {
        // Retain local trend data when report metrics endpoint is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [apiHealth.state, trendGranularity, startDate, endDate]);

  const filteredDailyData = useMemo<TrendPoint[]>(() => {
    const source = Array.isArray(remoteReports?.daily) ? remoteReports.daily : DAILY_TREND_DATA;
    return source.filter((d) => {
      if (startDate && d.date && d.date < startDate) return false;
      if (endDate && d.date && d.date > endDate) return false;
      return true;
    });
  }, [remoteReports, startDate, endDate]);

  const activeTrendData = useMemo<TrendPoint[]>(() => {
    if (trendGranularity === 'weekly') {
      return Array.isArray(remoteReports?.weekly) ? remoteReports.weekly : WEEKLY_TREND_DATA;
    }
    if (trendGranularity === 'monthly') {
      return Array.isArray(remoteReports?.monthly) ? remoteReports.monthly : MONTHLY_TREND_DATA;
    }
    return filteredDailyData;
  }, [trendGranularity, filteredDailyData, remoteReports]);

  const operatorActivityData = useMemo(() => {
    return operators.map((op) => ({
      name: op.name.split(' ')[0] || op.name,
      operatorId: op.operatorId,
      fullName: op.name,
      recognized: op.recognizedCount || 0,
      failed: Math.max(0, (op.totalDetections || 0) - (op.recognizedCount || 0)),
      total: op.totalDetections || 0,
      accuracy:
        op.totalDetections > 0
          ? Number(((op.recognizedCount / op.totalDetections) * 100).toFixed(1))
          : 0,
      status: op.status,
    }));
  }, [operators]);

  const summaryTotals = useMemo(() => {
    return activeTrendData.reduce(
      (acc, item) => ({
        total: acc.total + item.total,
        recognized: acc.recognized + item.recognized,
        failed: acc.failed + item.failed,
      }),
      { total: 0, recognized: 0, failed: 0 }
    );
  }, [activeTrendData]);

  const successPct =
    summaryTotals.total > 0
      ? ((summaryTotals.recognized / summaryTotals.total) * 100).toFixed(1)
      : '0.0';

  const handleExportReport = () => {
    const rows = activeTrendData.map((row) => ({
      period: row.label,
      totalDetections: row.total,
      recognizedPlates: row.recognized,
      failedRecognitions: row.failed,
      successRate: row.total > 0 ? `${((row.recognized / row.total) * 100).toFixed(1)}%` : '0%',
    }));

    exportToCsv(
      rows,
      [
        { key: 'period', label: 'Period' },
        { key: 'totalDetections', label: 'Total Detections' },
        { key: 'recognizedPlates', label: 'Recognized Plates' },
        { key: 'failedRecognitions', label: 'Failed Recognitions' },
        { key: 'successRate', label: 'Success Rate' },
      ],
      `alpr-analytics-${trendGranularity}-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Printable Report Header */}
      <div className="print-only border-b border-[#D3D1C8] pb-4">
        <h1 className="text-xl font-bold text-[#252824]">
          ALPR Vision — Analytics &amp; Operational Performance Report
        </h1>
        <p className="mt-1 text-xs text-[#777970]">
          Granularity: {GRANULARITY_LABELS[trendGranularity]} · Date Range: {startDate} to {endDate}{' '}
          · Generated: {new Date().toLocaleString()}
        </p>
      </div>

      {/* Controls & Date-Range Bar */}
      <div className="surface-card p-4 sm:p-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(['daily', 'weekly', 'monthly'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTrendGranularity(mode)}
                className="rounded-xl px-3.5 py-2 text-xs font-semibold transition"
                style={
                  trendGranularity === mode
                    ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-fg)' }
                    : {
                        backgroundColor: 'var(--bg-inset)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                {GRANULARITY_LABELS[mode]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {trendGranularity === 'daily' && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <CalendarRange className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="control-input px-2.5 py-1.5 text-xs"
                  aria-label="Start date"
                />
                <span>to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="control-input px-2.5 py-1.5 text-xs"
                  aria-label="End date"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handlePrintReport}
              className="btn-outline inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Report
            </button>

            <button
              type="button"
              disabled={activeTrendData.length === 0}
              onClick={handleExportReport}
              className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-4">
          <div className="surface-inset p-3">
            <span className="text-[11px] text-[var(--text-secondary)]">Period Total</span>
            <p className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
              {summaryTotals.total.toLocaleString()}
            </p>
          </div>
          <div className="surface-inset p-3">
            <span className="text-[11px] text-[var(--text-secondary)]">Successful Recognitions</span>
            <p
              className="mt-1 font-mono text-lg font-bold"
              style={{ color: 'var(--status-auth-text)' }}
            >
              {summaryTotals.recognized.toLocaleString()}
            </p>
          </div>
          <div className="surface-inset p-3">
            <span className="text-[11px] text-[var(--text-secondary)]">Failed Recognitions</span>
            <p
              className="mt-1 font-mono text-lg font-bold"
              style={{ color: 'var(--status-alert-text)' }}
            >
              {summaryTotals.failed.toLocaleString()}
            </p>
          </div>
          <div className="surface-inset p-3">
            <span className="text-[11px] text-[var(--text-secondary)]">Recognition Rate</span>
            <p
              className="mt-1 flex items-center gap-1.5 font-mono text-lg font-bold"
              style={{ color: 'var(--accent-primary)' }}
            >
              {successPct}%
              <TrendingUp className="h-4 w-4" />
            </p>
          </div>
        </div>
      </div>

      {/* Primary Charts Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Detection Volume Trend ({GRANULARITY_LABELS[trendGranularity]})
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Total vehicle detections across selected time intervals
            </p>
          </div>
          <div className="h-68 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activeTrendData} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis dataKey="label" stroke={chartTheme.axis} fontSize={11} />
                <YAxis stroke={chartTheme.axis} fontSize={11} />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total Detections"
                  stroke={chartTheme.accent}
                  strokeWidth={2}
                  fill={chartTheme.accent}
                  fillOpacity={0.14}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Successful vs Failed Recognitions
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Verified license plates compared against failed OCR reads
            </p>
          </div>
          <div className="h-68 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activeTrendData} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis dataKey="label" stroke={chartTheme.axis} fontSize={11} />
                <YAxis stroke={chartTheme.axis} fontSize={11} />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="recognized"
                  name="Recognized"
                  fill={chartTheme.success}
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="failed"
                  name="Failed"
                  fill={chartTheme.danger}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Vehicle Category Distribution
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Share of classified vehicle types
            </p>
          </div>
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={VEHICLE_CATEGORY_DATA}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="count"
                    nameKey="category"
                    stroke="none"
                  >
                    {VEHICLE_CATEGORY_DATA.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={chartTheme.tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2">
              {VEHICLE_CATEGORY_DATA.map((item) => (
                <div
                  key={item.category}
                  className="surface-inset flex items-center justify-between px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-2 text-[var(--text-primary)]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.category}
                  </span>
                  <span className="font-mono font-semibold text-[var(--text-secondary)]">
                    {item.count.toLocaleString()} ({item.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Confidence Score Distribution
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              OCR certainty buckets across processed frames
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={CONFIDENCE_DISTRIBUTION_DATA}
                margin={{ top: 8, right: 10, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis dataKey="range" stroke={chartTheme.axis} fontSize={11} />
                <YAxis stroke={chartTheme.axis} fontSize={11} />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="count"
                  name="Processed Plates"
                  fill={chartTheme.accent}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Operator Activity Analysis + Accuracy Trend */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Operator Activity Analysis
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Recognized vs failed detections processed per operator
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={operatorActivityData}
                margin={{ top: 8, right: 10, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis dataKey="name" stroke={chartTheme.axis} fontSize={11} />
                <YAxis stroke={chartTheme.axis} fontSize={11} />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="recognized"
                  name="Recognized"
                  stackId="a"
                  fill={chartTheme.success}
                />
                <Bar
                  dataKey="failed"
                  name="Failed"
                  stackId="a"
                  fill={chartTheme.danger}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Recognition Accuracy Rate Trend
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Percentage accuracy across selected interval
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={activeTrendData} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis dataKey="label" stroke={chartTheme.axis} fontSize={11} />
                <YAxis domain={[85, 100]} stroke={chartTheme.axis} fontSize={11} unit="%" />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="accuracy"
                  name="Accuracy (%)"
                  stroke={chartTheme.secondary}
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: chartTheme.secondary }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Printable Summary Table */}
      <div className="surface-card overflow-hidden">
        <div className="border-b border-[var(--border-subtle)] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Operator Activity Breakdown
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                <th className="px-4 py-2.5">Operator ID</th>
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Total Detections</th>
                <th className="px-4 py-2.5">Recognized</th>
                <th className="px-4 py-2.5">Failed</th>
                <th className="px-4 py-2.5">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {operatorActivityData.map((op) => (
                <tr key={op.operatorId}>
                  <td className="px-4 py-2.5 font-mono font-semibold">{op.operatorId}</td>
                  <td className="px-4 py-2.5">{op.fullName}</td>
                  <td className="px-4 py-2.5">{op.status}</td>
                  <td className="px-4 py-2.5 font-mono">{op.total}</td>
                  <td className="px-4 py-2.5 font-mono">{op.recognized}</td>
                  <td className="px-4 py-2.5 font-mono">{op.failed}</td>
                  <td className="px-4 py-2.5 font-mono font-semibold">{op.accuracy}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Calendar, Download, Eye, Search, X } from 'lucide-react';
import DataTable, { type TableColumn } from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import DetectionResult from '../../components/detection/DetectionResult';
import { useAuth } from '../../context/AuthContext';
import { useAppContext } from '../../context/AppContext';
import { exportToCsv } from '../../utils/csvExport';
import { formatConfidence } from '../../utils/formatters';
import type { DetectionRecord } from '../../types/alpr';

const PAGE_SIZE = 6;

export default function DetectionHistory() {
  const { session } = useAuth();
  const { detections } = useAppContext();

  const [plateSearch, setPlateSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState<DetectionRecord | null>(null);

  const scopedDetections = useMemo(() => {
    if (session.role === 'management') return detections;
    return detections.filter((item) => item.operatorId === session.user?.id);
  }, [detections, session.role, session.user?.id]);

  const filteredRecords = useMemo(() => {
    const query = plateSearch.trim().toLowerCase();
    return scopedDetections.filter((item) => {
      const matchesPlate =
        !query ||
        item.plateNumber.toLowerCase().includes(query) ||
        (item.vehicleType || '').toLowerCase().includes(query) ||
        (item.id || '').toLowerCase().includes(query);

      const matchesDate = !dateFilter || item.date === dateFilter;
      const matchesStatus =
        statusFilter === 'All' || item.status.toLowerCase() === statusFilter.toLowerCase();

      return matchesPlate && matchesDate && matchesStatus;
    });
  }, [scopedDetections, plateSearch, dateFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRecords = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, safePage]);

  const handleClearFilters = () => {
    setPlateSearch('');
    setDateFilter('');
    setStatusFilter('All');
    setCurrentPage(1);
  };

  const handleExportCsv = () => {
    const rowsToExport = filteredRecords.map((row, idx) => ({
      serialNumber: idx + 1,
      id: row.id,
      plateNumber: row.plateNumber,
      vehicleType: row.vehicleType,
      date: row.date,
      time: row.time,
      confidence: formatConfidence(row.confidence),
      status: row.status,
      camera: row.camera,
      sourceType: row.sourceType || 'Image Upload',
    }));

    exportToCsv(
      rowsToExport,
      [
        { key: 'serialNumber', label: 'Serial No.' },
        { key: 'id', label: 'Record ID' },
        { key: 'plateNumber', label: 'License Plate' },
        { key: 'vehicleType', label: 'Vehicle Category' },
        { key: 'date', label: 'Detection Date' },
        { key: 'time', label: 'Detection Time' },
        { key: 'confidence', label: 'Confidence' },
        { key: 'status', label: 'Detection Status' },
        { key: 'camera', label: 'Camera / Gate' },
        { key: 'sourceType', label: 'Source' },
      ],
      `alpr-detection-history-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  const columns: TableColumn<DetectionRecord>[] = [
    {
      key: 'serial',
      label: 'S.No',
      render: (_row, idx) => (
        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {(safePage - 1) * PAGE_SIZE + idx + 1}
        </span>
      ),
    },
    {
      key: 'plateNumber',
      label: 'License Plate',
      render: (row) => (
        <span className="plate-readout rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-xs font-bold text-[var(--text-primary)]">
          {row.plateNumber}
        </span>
      ),
    },
    {
      key: 'vehicleType',
      label: 'Vehicle Category',
      render: (row) => <span className="text-xs text-[var(--text-primary)]">{row.vehicleType}</span>,
    },
    {
      key: 'date',
      label: 'Detection Date & Time',
      render: (row) => (
        <div className="font-mono text-xs">
          <span className="block text-[var(--text-primary)]">{row.date}</span>
          <span className="text-[11px] text-[var(--text-secondary)]">{row.time}</span>
        </div>
      ),
    },
    {
      key: 'confidence',
      label: 'Confidence',
      render: (row) => (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[var(--bg-inset)]">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(100, Math.max(0, row.confidence))}%`,
                backgroundColor:
                  row.confidence >= 90 ? '#405A45' : row.confidence >= 75 ? '#D6A04A' : '#C56B62',
              }}
            />
          </div>
          <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
            {formatConfidence(row.confidence)}
          </span>
        </div>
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
          className="btn-outline inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium"
        >
          <Eye className="h-3.5 w-3.5" />
          Details
        </button>
      ),
    },
  ];

  const hasFilters = Boolean(plateSearch || dateFilter || statusFilter !== 'All');

  return (
    <div className="space-y-5">
      <div className="surface-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={plateSearch}
                onChange={(e) => {
                  setPlateSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search by license plate..."
                className="control-input w-full py-2 pr-3 pl-9 text-xs"
                aria-label="Search by license plate"
              />
            </div>

            <div className="relative">
              <Calendar className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="control-input py-2 pr-3 pl-9 text-xs"
                aria-label="Filter by detection date"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="control-input px-3 py-2 text-xs"
              aria-label="Filter by status"
            >
              <option value="All">All Statuses</option>
              <option value="Recognized">Recognized</option>
              <option value="Failed">Failed</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="btn-outline inline-flex items-center gap-1 px-3 py-2 text-xs text-[var(--text-secondary)]"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={filteredRecords.length === 0}
            onClick={handleExportCsv}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={paginatedRecords}
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filteredRecords.length}
        onPageChange={(page) => setCurrentPage(page)}
      />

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
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div className="surface-inset p-3">
                <span className="text-[var(--text-secondary)]">Source</span>
                <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                  {selectedRecord.sourceType || 'Image Upload'}
                </p>
              </div>
              <div className="surface-inset p-3">
                <span className="text-[var(--text-secondary)]">Camera / Lane</span>
                <p className="mt-0.5 truncate font-medium text-[var(--text-primary)]">
                  {selectedRecord.camera}
                </p>
              </div>
              <div className="surface-inset p-3">
                <span className="text-[var(--text-secondary)]">Operator</span>
                <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                  {selectedRecord.operatorName || selectedRecord.operatorId || 'System'}
                </p>
              </div>
            </div>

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
          </div>
        )}
      </Modal>
    </div>
  );
}

import { useMemo, useState, type FormEvent } from 'react';
import { Car, Download, Edit3, Eye, FileJson, Plus, Search, Trash2 } from 'lucide-react';
import DataTable, { type TableColumn } from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import RecognizedVehicleForm from '../../components/detection/RecognizedVehicleForm';
import { useAuth } from '../../context/AuthContext';
import { useAppContext } from '../../context/AppContext';
import { ENTRY_PURPOSES, VEHICLE_TYPES } from '../../data/demoData';
import { getVehicleByPlate } from '../../services/api';
import { exportToCsv } from '../../utils/csvExport';
import { formatConfidence } from '../../utils/formatters';
import type { DirectionType, VehicleRecord } from '../../types/alpr';

interface EditVehicleFormState {
  plateNumber: string;
  vehicleType: string;
  makeModel: string;
  vehicleColor: string;
  driverName: string;
  contactNumber: string;
  entryPurpose: string;
  direction: DirectionType | string;
  permitNumber: string;
  notes: string;
}

export default function VehicleRecords() {
  const { session } = useAuth();
  const {
    vehicleRecords,
    detections,
    apiHealth,
    updateVehicleEntry,
    deleteVehicleEntry,
  } = useAppContext();

  const isManagement = session.role === 'management';

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [purposeFilter, setPurposeFilter] = useState('All');
  const [directionFilter, setDirectionFilter] = useState('All');

  const [selectedVehicle, setSelectedVehicle] = useState<VehicleRecord | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<VehicleRecord | null>(null);
  const [editForm, setEditForm] = useState<EditVehicleFormState | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [remoteLookup, setRemoteLookup] = useState<{
    loading: boolean;
    data: Record<string, unknown> | null;
  }>({ loading: false, data: null });

  const scopedVehicles = useMemo(() => {
    if (isManagement) return vehicleRecords;
    return vehicleRecords.filter((v) => v.recordedById === session.user?.id);
  }, [vehicleRecords, isManagement, session.user?.id]);

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedVehicles.filter((v) => {
      const matchesSearch =
        !q ||
        v.plateNumber.toLowerCase().includes(q) ||
        (v.driverName || '').toLowerCase().includes(q) ||
        (v.makeModel || '').toLowerCase().includes(q) ||
        (v.contactNumber || '').toLowerCase().includes(q) ||
        (v.permitNumber || '').toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'All' || v.vehicleType === categoryFilter;
      const matchesPurpose = purposeFilter === 'All' || v.entryPurpose === purposeFilter;
      const matchesDirection = directionFilter === 'All' || v.direction === directionFilter;
      return matchesSearch && matchesCategory && matchesPurpose && matchesDirection;
    });
  }, [scopedVehicles, search, categoryFilter, purposeFilter, directionFilter]);

  const associatedDetections = useMemo(() => {
    if (!selectedVehicle) return [];
    return detections.filter(
      (d) => d.plateNumber.toUpperCase() === selectedVehicle.plateNumber.toUpperCase()
    );
  }, [detections, selectedVehicle]);

  const handleOpenDetails = async (vehicle: VehicleRecord) => {
    setSelectedVehicle(vehicle);
    setRemoteLookup({ loading: false, data: null });

    if (apiHealth.state === 'online') {
      setRemoteLookup({ loading: true, data: null });
      try {
        const data = await getVehicleByPlate(vehicle.plateNumber);
        setRemoteLookup({ loading: false, data });
      } catch {
        setRemoteLookup({ loading: false, data: null });
      }
    }
  };

  const handleOpenEdit = (vehicle: VehicleRecord) => {
    setEditingVehicle(vehicle);
    setEditForm({
      plateNumber: vehicle.plateNumber,
      vehicleType: vehicle.vehicleType || 'Car',
      makeModel: vehicle.makeModel || '',
      vehicleColor: vehicle.vehicleColor || '',
      driverName: vehicle.driverName || '',
      contactNumber: vehicle.contactNumber || '',
      entryPurpose: vehicle.entryPurpose || 'Visitor',
      direction: vehicle.direction || 'Entry',
      permitNumber: vehicle.permitNumber || '',
      notes: vehicle.notes || '',
    });
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingVehicle || !editForm) return;
    await updateVehicleEntry(editingVehicle.id, editForm);
    setEditingVehicle(null);
    setEditForm(null);
  };

  const handleExportCsv = () => {
    const rows = filteredVehicles.map((v) => ({ ...v }));
    exportToCsv(
      rows,
      [
        { key: 'id', label: 'Record ID' },
        { key: 'plateNumber', label: 'License Plate' },
        { key: 'vehicleType', label: 'Vehicle Type' },
        { key: 'makeModel', label: 'Make & Model' },
        { key: 'vehicleColor', label: 'Color' },
        { key: 'driverName', label: 'Driver / Owner' },
        { key: 'contactNumber', label: 'Contact' },
        { key: 'entryPurpose', label: 'Purpose' },
        { key: 'gateId', label: 'Gate' },
        { key: 'direction', label: 'Direction' },
        { key: 'permitNumber', label: 'Permit ID' },
        { key: 'lastDetectionDate', label: 'Last Detected Date' },
        { key: 'totalDetectionCount', label: 'Total Detections' },
        { key: 'recordedById', label: 'Recorded By' },
      ],
      `alpr-vehicle-records-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filteredVehicles, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alpr-vehicle-records-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const columns: TableColumn<VehicleRecord>[] = [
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
      key: 'vehicleInfo',
      label: 'Vehicle Details',
      render: (row) => (
        <div className="text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
            <Car className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
            {row.vehicleType}
            {row.makeModel && row.makeModel !== '-' ? ` · ${row.makeModel}` : ''}
          </span>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {row.vehicleColor && row.vehicleColor !== '-' ? row.vehicleColor : 'Color not specified'}
          </p>
        </div>
      ),
    },
    {
      key: 'driverName',
      label: 'Driver / Owner',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-[var(--text-primary)]">{row.driverName || 'Not entered'}</p>
          <p className="font-mono text-[11px] text-[var(--text-secondary)]">
            {row.contactNumber || '-'}
          </p>
        </div>
      ),
    },
    {
      key: 'entryPurpose',
      label: 'Purpose & Gate',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-[var(--text-primary)]">{row.entryPurpose || 'Visitor'}</p>
          <p className="font-mono text-[11px] text-[var(--text-secondary)]">
            {row.gateId || 'GATE-01'} · {row.direction || 'Entry'}
          </p>
        </div>
      ),
    },
    {
      key: 'lastDetectionDate',
      label: 'Last Detected',
      render: (row) => (
        <div className="font-mono text-xs">
          <span className="block text-[var(--text-primary)]">{row.lastDetectionDate}</span>
          <span className="text-[11px] text-[var(--text-secondary)]">
            {row.totalDetectionCount ?? 1} count
          </span>
        </div>
      ),
    },
    {
      key: 'registrationStatus',
      label: 'Status',
      render: (row) => <StatusBadge status={row.registrationStatus || 'Recognized'} />,
    },
    {
      key: 'action',
      label: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleOpenDetails(row)}
            className="btn-outline inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium"
          >
            <Eye className="h-3.5 w-3.5" />
            View
          </button>
          <button
            type="button"
            onClick={() => handleOpenEdit(row)}
            className="btn-outline inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </button>
          {isManagement && (
            <button
              type="button"
              onClick={() => deleteVehicleEntry(row.id)}
              className="inline-flex items-center rounded-lg px-2 py-1 text-xs font-medium transition"
              style={{
                backgroundColor: 'var(--status-alert-bg)',
                border: '1px solid var(--status-alert-border)',
                color: 'var(--status-alert-text)',
              }}
              title="Delete vehicle record"
              aria-label={`Delete ${row.plateNumber}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Centralized Vehicle Records ({filteredVehicles.length})
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Unified repository of recognized license plates and recorded vehicle details
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="btn-forest inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Vehicle Entry
          </button>
          <button
            type="button"
            disabled={filteredVehicles.length === 0}
            onClick={handleExportCsv}
            className="btn-outline inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            disabled={filteredVehicles.length === 0}
            onClick={handleExportJson}
            className="btn-outline inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium disabled:opacity-40"
          >
            <FileJson className="h-3.5 w-3.5" />
            JSON
          </button>
        </div>
      </div>

      <div className="surface-card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search plate, driver name, model, or permit..."
            className="control-input w-full py-2 pr-3 pl-9 text-xs"
            aria-label="Search vehicle records"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="control-input px-3 py-2 text-xs"
          aria-label="Filter by vehicle category"
        >
          <option value="All">All Categories</option>
          {VEHICLE_TYPES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={purposeFilter}
          onChange={(e) => setPurposeFilter(e.target.value)}
          className="control-input px-3 py-2 text-xs"
          aria-label="Filter by entry purpose"
        >
          <option value="All">All Purposes</option>
          {ENTRY_PURPOSES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={directionFilter}
          onChange={(e) => setDirectionFilter(e.target.value)}
          className="control-input px-3 py-2 text-xs"
          aria-label="Filter by direction"
        >
          <option value="All">Entry &amp; Exit</option>
          <option value="Entry">Entry Only</option>
          <option value="Exit">Exit Only</option>
        </select>
      </div>

      <DataTable columns={columns} data={filteredVehicles} />

      <Modal
        isOpen={Boolean(selectedVehicle)}
        onClose={() => setSelectedVehicle(null)}
        title={`Vehicle Details · ${selectedVehicle?.plateNumber || ''}`}
        subtitle={`Record ${selectedVehicle?.id || ''} · Recorded by ${selectedVehicle?.recordedById || 'System'}`}
      >
        {selectedVehicle && (
          <div className="space-y-4 text-xs">
            <div className="surface-inset flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-[11px] font-medium text-[var(--text-secondary)] uppercase">
                  License Plate Number
                </p>
                <p className="plate-readout mt-1 text-xl font-bold text-[var(--text-primary)]">
                  {selectedVehicle.plateNumber}
                </p>
              </div>
              <StatusBadge status={selectedVehicle.registrationStatus || 'Recognized'} />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="surface-inset p-3">
                <span className="text-[var(--text-secondary)]">Vehicle Type</span>
                <p className="mt-1 font-semibold text-[var(--text-primary)]">
                  {selectedVehicle.vehicleType}
                </p>
              </div>
              <div className="surface-inset p-3">
                <span className="text-[var(--text-secondary)]">Make &amp; Model</span>
                <p className="mt-1 font-semibold text-[var(--text-primary)]">
                  {selectedVehicle.makeModel || '-'}
                </p>
              </div>
              <div className="surface-inset p-3">
                <span className="text-[var(--text-secondary)]">Color</span>
                <p className="mt-1 font-semibold text-[var(--text-primary)]">
                  {selectedVehicle.vehicleColor || '-'}
                </p>
              </div>
              <div className="surface-inset p-3">
                <span className="text-[var(--text-secondary)]">Driver / Owner</span>
                <p className="mt-1 font-semibold text-[var(--text-primary)]">
                  {selectedVehicle.driverName || '-'}
                </p>
              </div>
              <div className="surface-inset p-3">
                <span className="text-[var(--text-secondary)]">Contact Number</span>
                <p className="mt-1 font-mono font-semibold text-[var(--text-primary)]">
                  {selectedVehicle.contactNumber || '-'}
                </p>
              </div>
              <div className="surface-inset p-3">
                <span className="text-[var(--text-secondary)]">Purpose &amp; Direction</span>
                <p className="mt-1 font-semibold text-[var(--text-primary)]">
                  {selectedVehicle.entryPurpose || '-'} · {selectedVehicle.direction || 'Entry'}
                </p>
              </div>
              <div className="surface-inset p-3">
                <span className="text-[var(--text-secondary)]">First Seen</span>
                <p className="mt-1 font-mono font-semibold text-[var(--text-primary)]">
                  {selectedVehicle.firstDetectionDate}
                </p>
              </div>
              <div className="surface-inset p-3">
                <span className="text-[var(--text-secondary)]">Last Seen</span>
                <p className="mt-1 font-mono font-semibold text-[var(--text-primary)]">
                  {selectedVehicle.lastDetectionDate} {selectedVehicle.lastDetectionTime || ''}
                </p>
              </div>
              <div className="surface-inset p-3">
                <span className="text-[var(--text-secondary)]">Permit / Pass ID</span>
                <p className="mt-1 font-mono font-semibold text-[var(--text-primary)]">
                  {selectedVehicle.permitNumber || '-'}
                </p>
              </div>
            </div>

            {selectedVehicle.notes && (
              <div className="surface-inset p-3.5">
                <span className="text-[var(--text-secondary)]">Remarks / Notes</span>
                <p className="mt-1 text-[var(--text-primary)]">{selectedVehicle.notes}</p>
              </div>
            )}

            {remoteLookup.loading && (
              <p className="text-[var(--text-secondary)]">Loading vehicle record...</p>
            )}
            {remoteLookup.data && (
              <div className="surface-inset p-3.5">
                <p className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
                  Database Registry Record
                </p>
                <pre className="mt-2 overflow-x-auto rounded-lg bg-[var(--bg-canvas)] p-2 font-mono text-[11px]">
                  {JSON.stringify(remoteLookup.data, null, 2)}
                </pre>
              </div>
            )}

            <div>
              <h4 className="mb-2 text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                Detection History for {selectedVehicle.plateNumber} ({associatedDetections.length})
              </h4>
              {associatedDetections.length === 0 ? (
                <div className="surface-inset p-4 text-center text-[var(--text-secondary)]">
                  No detection snapshots recorded for this plate yet.
                </div>
              ) : (
                <div className="max-h-52 divide-y divide-[var(--border-subtle)] overflow-y-auto rounded-xl border border-[var(--border-subtle)]">
                  {associatedDetections.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-surface)] px-3.5 py-2.5"
                    >
                      <div>
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {item.id}
                        </span>
                        <span className="ml-2 text-[var(--text-secondary)]">{item.camera}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                          {item.date} {item.time}
                        </span>
                        <span className="font-mono font-semibold">
                          {formatConfidence(item.confidence)}
                        </span>
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(editingVehicle && editForm)}
        onClose={() => {
          setEditingVehicle(null);
          setEditForm(null);
        }}
        title={`Edit Vehicle Details · ${editingVehicle?.plateNumber || ''}`}
        maxWidth="max-w-xl"
      >
        {editForm && (
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Vehicle Category
                </label>
                <select
                  value={editForm.vehicleType}
                  onChange={(e) => setEditForm({ ...editForm, vehicleType: e.target.value })}
                  className="control-input w-full px-3 py-2"
                >
                  {VEHICLE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Driver / Owner Name
                </label>
                <input
                  type="text"
                  value={editForm.driverName}
                  onChange={(e) => setEditForm({ ...editForm, driverName: e.target.value })}
                  className="control-input w-full px-3 py-2"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Contact Number
                </label>
                <input
                  type="text"
                  value={editForm.contactNumber}
                  onChange={(e) => setEditForm({ ...editForm, contactNumber: e.target.value })}
                  className="control-input w-full px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Make &amp; Model
                </label>
                <input
                  type="text"
                  value={editForm.makeModel}
                  onChange={(e) => setEditForm({ ...editForm, makeModel: e.target.value })}
                  className="control-input w-full px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Vehicle Color
                </label>
                <input
                  type="text"
                  value={editForm.vehicleColor}
                  onChange={(e) => setEditForm({ ...editForm, vehicleColor: e.target.value })}
                  className="control-input w-full px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Entry Purpose
                </label>
                <select
                  value={editForm.entryPurpose}
                  onChange={(e) => setEditForm({ ...editForm, entryPurpose: e.target.value })}
                  className="control-input w-full px-3 py-2"
                >
                  {ENTRY_PURPOSES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Direction
                </label>
                <select
                  value={editForm.direction}
                  onChange={(e) => setEditForm({ ...editForm, direction: e.target.value })}
                  className="control-input w-full px-3 py-2"
                >
                  <option value="Entry">Entry</option>
                  <option value="Exit">Exit</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Permit / Pass ID
                </label>
                <input
                  type="text"
                  value={editForm.permitNumber}
                  onChange={(e) => setEditForm({ ...editForm, permitNumber: e.target.value })}
                  className="control-input w-full px-3 py-2 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block font-medium text-[var(--text-secondary)]">Notes</label>
              <input
                type="text"
                value={editForm.notes}
                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                className="control-input w-full px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => {
                  setEditingVehicle(null);
                  setEditForm(null);
                }}
                className="btn-outline px-4 py-2 font-medium"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary px-4 py-2 font-semibold">
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Vehicle Entry"
        subtitle="Record license plate and required vehicle details"
        maxWidth="max-w-3xl"
      >
        <RecognizedVehicleForm onSaved={() => setAddModalOpen(false)} />
      </Modal>
    </div>
  );
}

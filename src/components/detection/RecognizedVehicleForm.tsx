import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ClipboardPlus, Save } from 'lucide-react';
import AlertBanner from '../common/AlertBanner';
import { useAuth } from '../../context/AuthContext';
import { useAppContext } from '../../context/AppContext';
import { CHECKPOINT_GATES, ENTRY_PURPOSES, VEHICLE_TYPES } from '../../data/demoData';
import { validateVehicleEntryFields } from '../../utils/validators';
import type { VehicleEntryInput, VehicleRecord } from '../../types/alpr';

interface RecognizedVehicleFormProps {
  recognizedPlate?: string;
  detectedVehicleType?: string;
  confidence?: number | null;
  defaultGateId?: string;
  snapshotUrl?: string | null;
  onSaved?: (record: VehicleRecord) => void;
}

export default function RecognizedVehicleForm({
  recognizedPlate = '',
  detectedVehicleType = 'Car',
  confidence = null,
  defaultGateId = CHECKPOINT_GATES[0].id,
  snapshotUrl = null,
  onSaved,
}: RecognizedVehicleFormProps) {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { saveVehicleEntry } = useAppContext();

  const [form, setForm] = useState<VehicleEntryInput>({
    plateNumber: recognizedPlate && recognizedPlate !== 'UNREADABLE' ? recognizedPlate : '',
    vehicleType: VEHICLE_TYPES.includes(detectedVehicleType) ? detectedVehicleType : 'Car',
    makeModel: '',
    vehicleColor: '',
    driverName: '',
    contactNumber: '',
    entryPurpose: ENTRY_PURPOSES[0],
    gateId: defaultGateId || CHECKPOINT_GATES[0].id,
    direction: 'Entry',
    permitNumber: '',
    notes: '',
  });

  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      plateNumber:
        recognizedPlate && recognizedPlate !== 'UNREADABLE'
          ? recognizedPlate.toUpperCase()
          : prev.plateNumber,
      vehicleType: VEHICLE_TYPES.includes(detectedVehicleType)
        ? detectedVehicleType
        : prev.vehicleType,
      gateId: defaultGateId || prev.gateId,
    }));
    setSavedNotice('');
    setErrors({});
  }, [recognizedPlate, detectedVehicleType, defaultGateId]);

  const recordsRoute =
    session.role === 'management' ? '/management/vehicles' : '/operator/vehicles';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavedNotice('');

    const check = validateVehicleEntryFields(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setIsSaving(true);
    const res = await saveVehicleEntry({
      ...form,
      plateNumber: form.plateNumber.trim().toUpperCase(),
      confidence,
      snapshotUrl,
    });
    setIsSaving(false);

    if (res.ok && res.record) {
      setSavedNotice(`Saved ${res.record.plateNumber} details to centralized Vehicle Records.`);
      if (onSaved) onSaved(res.record);
    }
  };

  return (
    <div className="surface-card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <ClipboardPlus className="h-4 w-4" style={{ color: 'var(--accent-secondary)' }} />
          <div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">
              Add Recognized Vehicle Details
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              Store required vehicle and driver details into centralized Vehicle Records
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(recordsRoute)}
          className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
          style={{ color: 'var(--accent-primary)' }}
        >
          Open Vehicle Records
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {savedNotice && (
        <AlertBanner
          variant="success"
          message={savedNotice}
          action={
            <button
              type="button"
              onClick={() => navigate(recordsRoute)}
              className="btn-outline px-3 py-1 text-xs font-semibold"
            >
              View Record
            </button>
          }
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4 text-xs">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              License Plate Number *
            </label>
            <input
              type="text"
              value={form.plateNumber}
              onChange={(e) => {
                setForm({ ...form, plateNumber: e.target.value.toUpperCase() });
                if (errors.plateNumber) setErrors((p) => ({ ...p, plateNumber: '' }));
              }}
              placeholder="e.g. AP39AB1234"
              className="control-input plate-readout w-full px-3 py-2 font-bold uppercase"
            />
            {errors.plateNumber && (
              <p className="mt-1 text-[11px]" style={{ color: 'var(--status-alert-text)' }}>
                {errors.plateNumber}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Vehicle Category *
            </label>
            <select
              value={form.vehicleType}
              onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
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
              Driver / Owner Name *
            </label>
            <input
              type="text"
              value={form.driverName}
              onChange={(e) => {
                setForm({ ...form, driverName: e.target.value });
                if (errors.driverName) setErrors((p) => ({ ...p, driverName: '' }));
              }}
              placeholder="Full name or fleet unit"
              className="control-input w-full px-3 py-2"
            />
            {errors.driverName && (
              <p className="mt-1 text-[11px]" style={{ color: 'var(--status-alert-text)' }}>
                {errors.driverName}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Contact Number
            </label>
            <input
              type="text"
              value={form.contactNumber}
              onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
              placeholder="+91-98000-00000"
              className="control-input w-full px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Make &amp; Model
            </label>
            <input
              type="text"
              value={form.makeModel}
              onChange={(e) => setForm({ ...form, makeModel: e.target.value })}
              placeholder="e.g. Hyundai Creta"
              className="control-input w-full px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Vehicle Color
            </label>
            <input
              type="text"
              value={form.vehicleColor}
              onChange={(e) => setForm({ ...form, vehicleColor: e.target.value })}
              placeholder="e.g. Graphite Grey"
              className="control-input w-full px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Entry Purpose *
            </label>
            <select
              value={form.entryPurpose}
              onChange={(e) => setForm({ ...form, entryPurpose: e.target.value })}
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
              Checkpoint Gate &amp; Direction
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.gateId}
                onChange={(e) => setForm({ ...form, gateId: e.target.value })}
                className="control-input px-2.5 py-2 font-mono"
              >
                {CHECKPOINT_GATES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.id}
                  </option>
                ))}
              </select>
              <select
                value={form.direction}
                onChange={(e) => setForm({ ...form, direction: e.target.value })}
                className="control-input px-2.5 py-2"
              >
                <option value="Entry">Entry</option>
                <option value="Exit">Exit</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Permit / Pass ID
            </label>
            <input
              type="text"
              value={form.permitNumber}
              onChange={(e) => setForm({ ...form, permitNumber: e.target.value })}
              placeholder="Optional pass number"
              className="control-input w-full px-3 py-2 font-mono"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-medium text-[var(--text-secondary)]">
            Remarks / Notes
          </label>
          <input
            type="text"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Optional inspection notes or visit details"
            className="control-input w-full px-3 py-2"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
            <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--status-auth-text)' }} />
            Accessible in both Operator &amp; Management Vehicle Records
          </span>

          <button
            type="submit"
            disabled={isSaving}
            className="btn-forest inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {isSaving ? 'Saving...' : 'Save to Vehicle Records'}
          </button>
        </div>
      </form>
    </div>
  );
}

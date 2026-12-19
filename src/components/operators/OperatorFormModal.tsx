import { useEffect, useState, type FormEvent } from 'react';
import Modal from '../common/Modal';
import AlertBanner from '../common/AlertBanner';
import { CHECKPOINT_GATES } from '../../data/demoData';
import { validateOperatorFields } from '../../utils/validators';
import type { OperatorAccount, OperatorFormValues, OperatorStatus } from '../../types/alpr';

interface OperatorFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialOperator?: OperatorAccount | null;
  onSubmit: (form: OperatorFormValues) => Promise<{ ok: boolean; error?: string }>;
}

export default function OperatorFormModal({
  isOpen,
  onClose,
  initialOperator = null,
  onSubmit,
}: OperatorFormModalProps) {
  const isEditing = Boolean(initialOperator);
  const [form, setForm] = useState<OperatorFormValues>({
    operatorId: '',
    username: '',
    name: '',
    email: '',
    contact: '',
    assignedGate: CHECKPOINT_GATES[0].id,
    status: 'Active',
  });
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setSubmitError('');
    if (initialOperator) {
      setForm({
        operatorId: initialOperator.operatorId || '',
        username: initialOperator.username || '',
        name: initialOperator.name || '',
        email: initialOperator.email || '',
        contact: initialOperator.contact || '',
        assignedGate: initialOperator.assignedGate || CHECKPOINT_GATES[0].id,
        status: initialOperator.status || 'Active',
      });
    } else {
      setForm({
        operatorId: '',
        username: '',
        name: '',
        email: '',
        contact: '',
        assignedGate: CHECKPOINT_GATES[0].id,
        status: 'Active',
      });
    }
  }, [initialOperator, isOpen]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const validation = validateOperatorFields(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSaving(true);
    const res = await onSubmit(form);
    setIsSaving(false);

    if (!res.ok) {
      setSubmitError(res.error || 'Unable to save operator account.');
      return;
    }

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isEditing && initialOperator
          ? `Edit Operator · ${initialOperator.operatorId}`
          : 'Add New Operator'
      }
      subtitle={
        isEditing
          ? 'Update operator contact details, station assignment, and status'
          : 'Provision a new checkpoint operator account'
      }
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4 text-xs">
        {submitError && <AlertBanner variant="error" message={submitError} />}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Operator ID
            </label>
            <input
              type="text"
              value={form.operatorId}
              disabled={isEditing}
              onChange={(e) => setForm({ ...form, operatorId: e.target.value.toUpperCase() })}
              placeholder="OP-2085"
              className="control-input w-full px-3 py-2 font-mono uppercase disabled:cursor-not-allowed disabled:bg-[var(--bg-inset)]"
            />
            {errors.operatorId && (
              <p className="mt-1 text-[11px]" style={{ color: 'var(--status-alert-text)' }}>
                {errors.operatorId}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Username
            </label>
            <input
              type="text"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="firstname.lastname"
              className="control-input w-full px-3 py-2"
            />
            {errors.username && (
              <p className="mt-1 text-[11px]" style={{ color: 'var(--status-alert-text)' }}>
                {errors.username}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Operator Full Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Full name"
              className="control-input w-full px-3 py-2"
            />
            {errors.name && (
              <p className="mt-1 text-[11px]" style={{ color: 'var(--status-alert-text)' }}>
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Email Address
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="operator@alpr-vision.local"
              className="control-input w-full px-3 py-2"
            />
            {errors.email && (
              <p className="mt-1 text-[11px]" style={{ color: 'var(--status-alert-text)' }}>
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Contact Information (Optional)
            </label>
            <input
              type="text"
              value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })}
              placeholder="+91-98000-00000"
              className="control-input w-full px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Assigned Checkpoint Gate
            </label>
            <select
              value={form.assignedGate}
              onChange={(e) => setForm({ ...form, assignedGate: e.target.value })}
              className="control-input w-full px-3 py-2"
            >
              {CHECKPOINT_GATES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block font-medium text-[var(--text-secondary)]">
            Account Status
          </label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as OperatorStatus })}
            className="control-input w-full px-3 py-2 sm:w-48"
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
          <button type="button" onClick={onClose} className="btn-outline px-4 py-2 font-medium">
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="btn-primary px-4 py-2 font-semibold disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : isEditing ? 'Update Operator' : 'Create Operator'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

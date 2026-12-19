import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import { formatConfidence } from '../../utils/formatters';
import type { DetectionRecord, OperatorAccount } from '../../types/alpr';

interface OperatorActivityModalProps {
  operator: OperatorAccount | null;
  detections?: DetectionRecord[];
  onClose: () => void;
}

export default function OperatorActivityModal({
  operator,
  detections = [],
  onClose,
}: OperatorActivityModalProps) {
  if (!operator) return null;

  const operatorEvents = detections.filter(
    (d) =>
      d.operatorId === operator.operatorId ||
      (d.operatorName && d.operatorName.toLowerCase() === operator.name.toLowerCase())
  );

  const accuracyPct =
    operator.totalDetections > 0
      ? ((operator.recognizedCount / operator.totalDetections) * 100).toFixed(1)
      : '0.0';

  return (
    <Modal
      isOpen={Boolean(operator)}
      onClose={onClose}
      title={`Operator Activity · ${operator.name}`}
      subtitle={`${operator.operatorId} · Created ${operator.createdAt} · Last active ${operator.lastActive}`}
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
          <div>
            <p className="font-mono font-bold text-[var(--text-primary)]">{operator.operatorId}</p>
            <p className="text-[var(--text-secondary)]">
              {operator.email} {operator.contact ? `· ${operator.contact}` : ''}
            </p>
          </div>
          <StatusBadge status={operator.status} />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="surface-inset p-3">
            <span className="text-[var(--text-secondary)]">Total Detections</span>
            <p className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
              {operator.totalDetections}
            </p>
          </div>
          <div className="surface-inset p-3">
            <span className="text-[var(--text-secondary)]">Recognized</span>
            <p
              className="mt-1 font-mono text-base font-bold"
              style={{ color: 'var(--status-auth-text)' }}
            >
              {operator.recognizedCount}
            </p>
          </div>
          <div className="surface-inset p-3">
            <span className="text-[var(--text-secondary)]">Success Rate</span>
            <p className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
              {accuracyPct}%
            </p>
          </div>
          <div className="surface-inset p-3">
            <span className="text-[var(--text-secondary)]">Avg Confidence</span>
            <p className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
              {formatConfidence(operator.avgConfidence)}
            </p>
          </div>
        </div>

        <div>
          <h4 className="mb-2 text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
            Associated Detection Activity ({operatorEvents.length})
          </h4>
          {operatorEvents.length === 0 ? (
            <div className="surface-inset p-4 text-center text-[var(--text-secondary)]">
              No recent detection events recorded in the current history window.
            </div>
          ) : (
            <div className="max-h-64 divide-y divide-[var(--border-subtle)] overflow-y-auto rounded-xl border border-[var(--border-subtle)]">
              {operatorEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-surface)] px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="plate-readout rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 font-bold text-[var(--text-primary)]">
                      {ev.plateNumber}
                    </span>
                    <span className="text-[var(--text-secondary)]">{ev.vehicleType}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                      {ev.date} {ev.time}
                    </span>
                    <span className="font-mono font-semibold">{formatConfidence(ev.confidence)}</span>
                    <StatusBadge status={ev.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

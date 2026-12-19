import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface TableColumn<T> {
  key: string;
  label: string;
  headerClassName?: string;
  cellClassName?: string;
  render?: (row: T, index: number) => ReactNode;
}

interface DataTableProps<T extends { id?: string }> {
  columns: TableColumn<T>[];
  data: T[];
  emptyMessage?: string;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  totalItems?: number;
  compact?: boolean;
}

export default function DataTable<T extends { id?: string }>({
  columns,
  data,
  emptyMessage = 'No records match your filters.',
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  totalItems,
  compact = false,
}: DataTableProps<T>) {
  const cellPadding = compact ? 'px-3 py-2.5' : 'px-4 py-3';

  return (
    <div className="surface-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`${cellPadding} whitespace-nowrap ${col.headerClassName || ''}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-6 py-10 text-center text-xs text-[var(--text-secondary)]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row, idx) => (
                <tr key={row.id || idx} className="transition-colors hover:bg-[var(--bg-hover)]">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`${cellPadding} align-middle text-[var(--text-primary)] ${
                        col.cellClassName || ''
                      }`}
                    >
                      {col.render
                        ? col.render(row, idx)
                        : String((row as Record<string, unknown>)[col.key] ?? '')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {onPageChange && totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
          <span>
            Page <strong className="text-[var(--text-primary)]">{currentPage}</strong> of{' '}
            <strong className="text-[var(--text-primary)]">{totalPages}</strong>
            {typeof totalItems === 'number' && ` · ${totalItems} records`}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              className="btn-outline inline-flex items-center gap-1 px-2.5 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="btn-outline inline-flex items-center gap-1 px-2.5 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

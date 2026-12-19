export interface CsvColumn<T> {
  key: keyof T | string;
  label: string;
}

function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '""';
  }
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

export function exportToCsv<T extends Record<string, unknown>>(
  rows: T[],
  columns: CsvColumn<T>[],
  filename = 'alpr-export.csv'
): boolean {
  if (!Array.isArray(rows) || rows.length === 0) {
    return false;
  }

  const headerLine = columns.map((col) => sanitizeCsvCell(col.label)).join(',');
  const dataLines = rows.map((row) =>
    columns.map((col) => sanitizeCsvCell(row[col.key as string])).join(',')
  );

  const csvContent = [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

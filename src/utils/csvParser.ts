/**
 * Robust RFC-4180 CSV parser that handles:
 * - Quoted fields containing commas, quotes (""), and multiline newlines (\n / \r\n)
 * - BOM prefix (\uFEFF)
 * - Mixed CRLF / LF line endings
 * - Trailing empty lines
 */
export function parseCSV(text: string): string[][] {
  if (!text) return [];
  const cleaned = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // Drop trailing completely empty rows
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

/**
 * Convert parsed CSV rows into objects keyed by trimmed header names.
 * Falls back to exact header lookup if needed, ignores specified excluded columns.
 */
export function csvRowsToObjects(
  rows: string[][],
  ignoredHeaders: string[] = [],
): Record<string, string>[] {
  if (rows.length < 2) return [];
  const ignoredSet = new Set(ignoredHeaders.map((h) => h.trim().toLowerCase()));
  const headers = rows[0].map((h) => h.trim());

  const result: Record<string, string>[] = [];
  for (let i = 1; i < rows.length; i++) {
    const rawRow = rows[i];
    // Skip empty rows
    if (!rawRow.some((cell) => cell && cell.trim() !== '')) continue;

    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      const header = headers[c];
      if (!header) continue;
      if (ignoredSet.has(header.toLowerCase())) continue;
      obj[header] = (rawRow[c] ?? '').trim();
    }
    result.push(obj);
  }
  return result;
}

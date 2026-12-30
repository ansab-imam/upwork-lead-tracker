export interface ParsedRow {
  [key: string]: string;
}

/**
 * Parses CSV text into a header row and one object per data row.
 * Follows RFC 4180: quoted fields may contain commas, doubled quotes ("")
 * and line breaks, so multi-line notes exported from Excel or Google Sheets
 * stay in one cell. A leading byte-order mark (added by Excel's
 * "CSV UTF-8" option) is removed so the first header still matches.
 * Fields are trimmed and blank lines are skipped.
 */
export function parseCSV(text: string): { headers: string[]; rows: ParsedRow[] } {
  const input = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      record.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++;
      record.push(field.trim());
      records.push(record);
      record = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || record.length > 0) {
    record.push(field.trim());
    records.push(record);
  }

  const nonBlank = records.filter(r => r.some(cell => cell !== ''));
  if (nonBlank.length === 0) return { headers: [], rows: [] };

  const [headers, ...data] = nonBlank;
  const rows = data.map(vals => {
    const row: ParsedRow = {};
    headers.forEach((h, i) => { row[h] = vals[i] ?? ''; });
    return row;
  });
  return { headers, rows };
}

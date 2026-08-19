import type { Client } from './types';

export interface ClientFieldDef {
  key: keyof Omit<Client, 'id'>;
  label: string;
  hints: string[];
}

export const CLIENT_FIELDS: ClientFieldDef[] = [
  { key: 'name', label: 'Nombre', hints: ['nombre', 'cliente', 'name', 'apellido'] },
  { key: 'phone', label: 'Teléfono', hints: ['telefono', 'teléfono', 'phone', 'celular', 'whatsapp'] },
  { key: 'email', label: 'Email', hints: ['email', 'correo', 'mail'] },
  { key: 'interest', label: 'Propiedad / interés', hints: ['propiedad', 'interes', 'interés', 'referencia', 'operacion', 'operación'] },
  { key: 'note', label: 'Nota', hints: ['nota', 'notas', 'observacion', 'observación', 'comentario'] },
];

export type ColumnMap = Partial<Record<ClientFieldDef['key'], number>>;

export interface ParsedSheet {
  headers: string[];
  dataRows: unknown[][];
  colMap: ColumnMap;
}

/** Reads the first sheet, guesses a column mapping per field from header keywords.
 *  Loads the (large) xlsx parser lazily, on first use, to keep it out of the main bundle. */
export async function parseSpreadsheet(binaryStr: string): Promise<ParsedSheet> {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(binaryStr, { type: 'binary' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  const headers = (rows[0] || []).map((h) => String(h));
  const dataRows = rows.slice(1).filter((r) => r.some((c) => String(c).trim() !== ''));

  const colMap: ColumnMap = {};
  CLIENT_FIELDS.forEach((f) => {
    const idx = headers.findIndex((h) => f.hints.some((hint) => h.toLowerCase().includes(hint)));
    if (idx >= 0) colMap[f.key] = idx;
  });

  return { headers, dataRows, colMap };
}

/** Builds Client records from parsed rows using the (possibly user-adjusted) column map. Skips fully-empty rows. */
export function buildClientsFromRows(dataRows: unknown[][], colMap: ColumnMap): Client[] {
  return dataRows
    .map((row, i) => {
      const get = (key: ClientFieldDef['key']) => {
        const idx = colMap[key];
        return idx != null && idx >= 0 ? String(row[idx] ?? '').trim() : '';
      };
      const client: Client = {
        id: `cl${Date.now()}_${i}`,
        name: get('name'),
        phone: get('phone'),
        email: get('email'),
        interest: get('interest'),
        note: get('note'),
      };
      return client;
    })
    .filter((c) => c.name || c.phone || c.email);
}

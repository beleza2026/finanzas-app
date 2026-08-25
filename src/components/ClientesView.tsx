import type { ChangeEvent } from 'react';
import type { Client } from '../lib/types';
import { CLIENT_FIELDS, type ColumnMap } from '../lib/clientImport';

interface ImportState {
  mapping: boolean;
  fileName: string;
  headers: string[];
  dataRows: unknown[][];
  colMap: ColumnMap;
}

interface Props {
  clients: Client[];
  onOpenNewClient: () => void;
  onUpdateClient: (id: string, patch: Partial<Client>) => void;
  onDeleteClient: (id: string) => void;
  onFileSelected: (file: File) => void;
  importState: ImportState;
  onColMapChange: (key: keyof ColumnMap, idx: number) => void;
  onCancelImport: () => void;
  onConfirmImport: () => void;
}

export default function ClientesView({
  clients, onOpenNewClient, onUpdateClient, onDeleteClient,
  onFileSelected, importState, onColMapChange, onCancelImport, onConfirmImport,
}: Props) {
  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
    e.target.value = '';
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
        <p style={{ maxWidth: 560, color: 'var(--color-neutral-700)', margin: 0 }}>
          Cargá tu planilla de clientes (Excel o CSV) una vez — queda guardada acá en tu navegador. Podés agregar más
          clientes a mano o importar otra planilla después.
        </p>
        <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            Importar Excel/CSV
            <input type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={handleFile} />
          </label>
          <button className="btn btn-primary" onClick={onOpenNewClient}>+ Nuevo cliente</button>
        </div>
      </div>

      {importState.mapping && (
        <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
          <div className="card-kicker">Mapeo de columnas — {importState.fileName}</div>
          <div className="card-body">
            <p style={{ color: 'var(--color-neutral-700)', marginTop: 0 }}>
              Elegí qué columna de tu planilla corresponde a cada dato. {importState.dataRows.length} filas detectadas.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px,1fr))', gap: 'var(--space-3)' }}>
              {CLIENT_FIELDS.map((f) => (
                <div className="field" key={f.key}>
                  <label>{f.label}</label>
                  <select
                    className="input"
                    value={String(importState.colMap[f.key] ?? -1)}
                    onChange={(e) => onColMapChange(f.key, Number(e.target.value))}
                  >
                    <option value="-1">Ignorar</option>
                    {importState.headers.map((h, i) => (
                      <option key={i} value={i}>{h || `Columna ${i + 1}`}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
              <button className="btn btn-ghost" onClick={onCancelImport}>Cancelar</button>
              <button className="btn btn-primary" onClick={onConfirmImport}>Importar {importState.dataRows.length} clientes</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ overflowX: 'auto' }}>
        <table className="table" style={{ width: '100%', minWidth: 760 }}>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Teléfono</th>
              <th>Email</th>
              <th>Propiedad / interés</th>
              <th>Nota</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c.id}>
                <td><input className="input" type="text" style={{ padding: '4px 6px' }} value={c.name} onChange={(e) => onUpdateClient(c.id, { name: e.target.value })} /></td>
                <td><input className="input" type="text" style={{ padding: '4px 6px' }} value={c.phone} onChange={(e) => onUpdateClient(c.id, { phone: e.target.value })} /></td>
                <td><input className="input" type="text" style={{ padding: '4px 6px' }} value={c.email} onChange={(e) => onUpdateClient(c.id, { email: e.target.value })} /></td>
                <td><input className="input" type="text" style={{ padding: '4px 6px' }} value={c.interest} onChange={(e) => onUpdateClient(c.id, { interest: e.target.value })} /></td>
                <td><input className="input" type="text" style={{ padding: '4px 6px' }} value={c.note} onChange={(e) => onUpdateClient(c.id, { note: e.target.value })} /></td>
                <td><button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger-700)' }} onClick={() => onDeleteClient(c.id)}>Borrar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {clients.length === 0 && (
        <p style={{ color: 'var(--color-neutral-700)' }}>Todavía no cargaste clientes.</p>
      )}
    </div>
  );
}

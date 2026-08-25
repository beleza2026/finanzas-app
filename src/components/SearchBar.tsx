import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Client, Operation, View } from '../lib/types';
import { fmtMoney, weightedIncome } from '../lib/calculations';

interface Props {
  operations: Operation[];
  clients: Client[];
  onOpenOperation: (op: Operation) => void;
  onGoToClientes: () => void;
  onChangeView: (v: View) => void;
}

const MAX_RESULTS = 6;

export default function SearchBar({ operations, clients, onOpenOperation, onGoToClientes, onChangeView }: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const q = query.trim().toLowerCase();

  const opMatches = useMemo(() => {
    if (!q) return [];
    return operations
      .filter((o) => o.name.toLowerCase().includes(q) || (o.ownerName || '').toLowerCase().includes(q))
      .slice(0, MAX_RESULTS);
  }, [operations, q]);

  const clientMatches = useMemo(() => {
    if (!q) return [];
    return clients.filter((c) => c.name.toLowerCase().includes(q)).slice(0, MAX_RESULTS);
  }, [clients, q]);

  const hasResults = opMatches.length > 0 || clientMatches.length > 0;

  function pickOperation(op: Operation) {
    onChangeView('table');
    onOpenOperation(op);
    setQuery('');
    setOpen(false);
  }
  function pickClient() {
    onGoToClientes();
    setQuery('');
    setOpen(false);
  }

  return (
    <div style={{ position: 'relative', minWidth: 220, flex: '1 1 260px', maxWidth: 360 }}>
      <div style={{ position: 'relative' }}>
        <Search size={16} color="var(--color-neutral-500)" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
        <input
          className="input"
          type="text"
          placeholder="Buscar propiedad, propietario o cliente…"
          style={{ paddingLeft: 32 }}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
      </div>
      {open && q && (
        <div
          className="card"
          style={{
            position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, zIndex: 50,
            maxHeight: 320, overflowY: 'auto', padding: 0,
          }}
        >
          {!hasResults && (
            <div style={{ padding: 'var(--space-3)', fontSize: 13, color: 'var(--color-neutral-700)' }}>Sin resultados.</div>
          )}
          {opMatches.length > 0 && (
            <div>
              <div style={{ padding: '6px var(--space-3)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-neutral-700)', background: 'var(--color-neutral-100)' }}>
                Operaciones
              </div>
              {opMatches.map((op) => (
                <div
                  key={op.id}
                  onMouseDown={() => pickOperation(op)}
                  style={{ padding: '8px var(--space-3)', cursor: 'pointer', borderTop: '1px solid var(--color-neutral-200)' }}
                >
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{op.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-neutral-700)' }}>
                    {op.ownerName || '—'} · {fmtMoney(weightedIncome(op), op.currency)}
                  </div>
                </div>
              ))}
            </div>
          )}
          {clientMatches.length > 0 && (
            <div>
              <div style={{ padding: '6px var(--space-3)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-neutral-700)', background: 'var(--color-neutral-100)' }}>
                Clientes
              </div>
              {clientMatches.map((c) => (
                <div
                  key={c.id}
                  onMouseDown={pickClient}
                  style={{ padding: '8px var(--space-3)', cursor: 'pointer', borderTop: '1px solid var(--color-neutral-200)' }}
                >
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{c.name || '(sin nombre)'}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-neutral-700)' }}>{c.phone || c.email || c.interest || '—'}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

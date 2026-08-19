import type { View } from '../lib/types';

const TABS: { key: View; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'table', label: 'Operaciones' },
  { key: 'historico', label: 'Histórico' },
  { key: 'contexto', label: 'Contexto' },
  { key: 'clientes', label: 'Clientes' },
];

interface Props {
  view: View;
  onChangeView: (v: View) => void;
}

export default function Nav({ view, onChangeView }: Props) {
  return (
    <div className="nav" style={{ justifyContent: 'space-between', borderBottom: '2px solid var(--color-divider)' }}>
      <div className="nav-brand">Pipeline Inmobiliario</div>
      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`btn ${view === t.key ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => onChangeView(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}

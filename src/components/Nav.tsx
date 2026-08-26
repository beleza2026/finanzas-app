import { LayoutDashboard, Table2, History, Globe, Users, Wallet, Compass, CalendarDays, Download, LogOut, Building2 } from 'lucide-react';
import type { View } from '../lib/types';

const TABS: { key: View; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'table', label: 'Operaciones', icon: Table2 },
  { key: 'historico', label: 'Histórico', icon: History },
  { key: 'contexto', label: 'Contexto', icon: Globe },
  { key: 'clientes', label: 'Clientes', icon: Users },
  { key: 'finanzas', label: 'Finanzas', icon: Wallet },
  { key: 'buscador', label: 'Buscador', icon: Compass },
  { key: 'calendario', label: 'Calendario', icon: CalendarDays },
];

interface Props {
  view: View;
  onChangeView: (v: View) => void;
  onSignOut?: () => void;
  onExport?: () => void;
}

export default function Nav({ view, onChangeView, onSignOut, onExport }: Props) {
  return (
    <div className="nav" style={{ justifyContent: 'space-between' }}>
      <div className="nav-brand">
        <Building2 size={20} />
        Pipeline Inmobiliario
      </div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              className={`nav-tab ${view === t.key ? 'active' : ''}`}
              onClick={() => onChangeView(t.key)}
            >
              <Icon size={15} />
              {t.label}
            </button>
          );
        })}
        {onExport && (
          <button className="nav-action" style={{ marginLeft: 8 }} onClick={onExport}>
            <Download size={15} />
            Exportar
          </button>
        )}
        {onSignOut && (
          <button className="nav-action" onClick={onSignOut}>
            <LogOut size={15} />
            Salir
          </button>
        )}
      </div>
    </div>
  );
}

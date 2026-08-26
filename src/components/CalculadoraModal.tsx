import { useState } from 'react';
import { Calculator } from 'lucide-react';
import type { Currency } from '../lib/types';
import { fmtMoney, grossCommission, netCommission } from '../lib/calculations';

interface Props {
  onClose: () => void;
}

export default function CalculadoraModal({ onClose }: Props) {
  const [value, setValue] = useState(0);
  const [currency, setCurrency] = useState<Currency>('USD');
  const [commissionPct, setCommissionPct] = useState(3);
  const [agencyPct, setAgencyPct] = useState(0);

  const gross = grossCommission({ value, commissionPct });
  const net = netCommission({ value, commissionPct, agencyPct });

  return (
    <div className="dialog-backdrop">
      <div className="dialog" style={{ maxWidth: 420 }}>
        <div className="dialog-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Calculator size={22} />
          Calculadora de comisión
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Valor de la propiedad</label>
            <input className="input" type="number" min={0} value={value || ''} placeholder="0" onChange={(e) => setValue(Number(e.target.value))} />
          </div>
          <div className="field">
            <label>Moneda</label>
            <select className="input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              <option value="ARS">ARS</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <div className="field">
            <label>% Comisión</label>
            <input className="input" type="number" min={0} max={100} value={commissionPct} onChange={(e) => setCommissionPct(Number(e.target.value))} />
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>% Martillero / inmo (sobre la comisión)</label>
            <input className="input" type="number" min={0} max={100} value={agencyPct} onChange={(e) => setAgencyPct(Number(e.target.value))} />
          </div>
        </div>

        <div className="stat-card" style={{ '--stat-color': 'var(--color-primary-600)', '--stat-color-bg': 'var(--color-primary-100)' } as React.CSSProperties}>
          <div className="card-kicker">Resultado</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
            <span>Comisión bruta: <strong className="card-title" style={{ fontSize: 16 }}>{fmtMoney(gross, currency)}</strong></span>
            <span>Comisión neta (tuya): <strong className="card-title" style={{ fontSize: 18, color: 'var(--color-primary-700)' }}>{fmtMoney(net, currency)}</strong></span>
          </div>
        </div>

        <div className="dialog-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}

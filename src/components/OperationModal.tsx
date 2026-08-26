import { CheckCircle2, Circle } from 'lucide-react';
import type { Market, Operation, OperationStatus, OperationType } from '../lib/types';
import { fmtMoney, getChecklist, grossCommission, netCommission, weightedIncome } from '../lib/calculations';

interface Props {
  isNew: boolean;
  form: Operation;
  onChange: (patch: Partial<Operation>) => void;
  onSave: () => void;
  onCancel: () => void;
}

export default function OperationModal({ isNew, form, onChange, onSave, onCancel }: Props) {
  const isAlquiler = form.type === 'alquiler';
  const isCobrada = form.status === 'cobrada';
  const title = isNew ? 'Nueva operación' : (form.name || 'Detalle de operación');
  const checklist = getChecklist(form);
  const checklistDone = checklist.filter((c) => c.done).length;

  function toggleChecklistItem(id: string) {
    onChange({ checklist: checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)) });
  }

  return (
    <div className="dialog-backdrop">
      <div className="dialog" style={{ maxWidth: 560 }}>
        <div className="dialog-title">{title}</div>
        <div className="dialog-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Propiedad / referencia</label>
            <input className="input" type="text" value={form.name} onChange={(e) => onChange({ name: e.target.value })} />
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Nombre del propietario</label>
            <input className="input" type="text" value={form.ownerName || ''} onChange={(e) => onChange({ ownerName: e.target.value })} />
          </div>
          <div className="field">
            <label>Tipo</label>
            <select className="input" value={form.type} onChange={(e) => onChange({ type: e.target.value as OperationType })}>
              <option value="venta">Venta</option>
              <option value="alquiler">Alquiler</option>
              <option value="alquiler_temporario">Alquiler temporario</option>
            </select>
          </div>
          <div className="field">
            <label>Mercado</label>
            <select className="input" value={form.market} onChange={(e) => onChange({ market: e.target.value as Market })}>
              <option value="AR">Argentina</option>
              <option value="Miami">Miami</option>
            </select>
          </div>

          {isAlquiler && (
            <div className="field">
              <label>Alquiler mensual</label>
              <input className="input" type="number" value={form.monthlyRent || 0} onChange={(e) => onChange({ monthlyRent: Number(e.target.value) })} />
            </div>
          )}
          {isAlquiler && (
            <div className="field">
              <label>Cantidad de meses</label>
              <input className="input" type="number" value={form.totalMonths || 0} onChange={(e) => onChange({ totalMonths: Number(e.target.value) })} />
            </div>
          )}
          {isAlquiler && (
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label>Monto total del contrato (calculado)</label>
              <div className="input" style={{ background: 'var(--color-neutral-100)', display: 'flex', alignItems: 'center' }}>
                {fmtMoney(form.value, form.currency)}
              </div>
            </div>
          )}
          {!isAlquiler && (
            <div className="field">
              <label>Valor de la operación</label>
              <input className="input" type="number" value={form.value} onChange={(e) => onChange({ value: Number(e.target.value) })} />
            </div>
          )}

          <div className="field">
            <label>Moneda</label>
            <select className="input" value={form.currency} onChange={(e) => onChange({ currency: e.target.value as Operation['currency'] })}>
              <option value="ARS">ARS</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <div className="field">
            <label>% Comisión esperada (sobre el valor)</label>
            <input className="input" type="number" value={form.commissionPct} onChange={(e) => onChange({ commissionPct: Number(e.target.value) })} />
          </div>
          <div className="field">
            <label>% Martillero / inmo (sobre la comisión)</label>
            <input className="input" type="number" min={0} max={100} value={form.agencyPct || 0} onChange={(e) => onChange({ agencyPct: Number(e.target.value) })} />
          </div>
          <div className="field">
            <label>% Probabilidad de cierre</label>
            <input className="input" type="number" min={0} max={100} value={form.probabilityPct} onChange={(e) => onChange({ probabilityPct: Number(e.target.value) })} />
          </div>
          <div className="field">
            <label>Fecha estimada de cobro</label>
            <input className="input" type="date" value={form.expectedDate} onChange={(e) => onChange({ expectedDate: e.target.value })} />
          </div>
          <div className="field">
            <label>Estado</label>
            <select className="input" value={form.status} onChange={(e) => onChange({ status: e.target.value as OperationStatus })}>
              <option value="en_curso">En curso</option>
              <option value="negociacion">Negociación</option>
              <option value="reservado">Reservado</option>
              <option value="cobrada">Cobrada</option>
              <option value="caido">Caído</option>
            </select>
          </div>

          {isCobrada && (
            <div className="field">
              <label>Monto real cobrado</label>
              <input className="input" type="number" value={form.actualAmount ?? 0} onChange={(e) => onChange({ actualAmount: Number(e.target.value) })} />
            </div>
          )}
          {isCobrada && (
            <div className="field">
              <label>Fecha real de cobro</label>
              <input className="input" type="date" value={form.actualDate ?? ''} onChange={(e) => onChange({ actualDate: e.target.value })} />
            </div>
          )}

          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Nota rápida</label>
            <textarea className="input" rows={3} value={form.note} onChange={(e) => onChange({ note: e.target.value })} />
          </div>

          <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', fontSize: 14, color: 'var(--color-neutral-700)' }}>
            <span>Comisión bruta: <strong>{fmtMoney(grossCommission(form), form.currency)}</strong></span>
            <span>Comisión neta (tuya): <strong>{fmtMoney(netCommission(form), form.currency)}</strong></span>
            <span>Ingreso ponderado: <strong style={{ color: 'var(--color-secondary-700)' }}>{fmtMoney(weightedIncome(form), form.currency)}</strong></span>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <div className="hr" style={{ margin: 'var(--space-2) 0 var(--space-3)' }} />
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Checklist de cierre</span>
              <span style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 600, color: 'var(--color-neutral-600)' }}>
                {checklistDone}/{checklist.length}
              </span>
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
              {checklist.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleChecklistItem(item.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none',
                    padding: '2px 0', cursor: 'pointer', textAlign: 'left', font: 'inherit',
                    color: item.done ? 'var(--color-success-700)' : 'var(--color-text)',
                  }}
                >
                  {item.done ? <CheckCircle2 size={17} color="var(--color-success-600)" /> : <Circle size={17} color="var(--color-neutral-400)" />}
                  <span style={{ fontSize: 14, textDecoration: item.done ? 'line-through' : 'none' }}>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="dialog-actions">
          <button className="btn btn-ghost" onClick={onCancel}>Cancelar</button>
          <button className="btn btn-primary" onClick={onSave}>Guardar</button>
        </div>
      </div>
    </div>
  );
}

import { useMemo } from 'react';
import { Wallet, TrendingDown } from 'lucide-react';
import type { BudgetItem, Currency, IncomeItem } from '../lib/types';
import { fmtMoney } from '../lib/calculations';

interface Props {
  budgetItems: BudgetItem[];
  incomeItems: IncomeItem[];
  onAddBudgetItem: () => void;
  onUpdateBudgetItem: (id: string, patch: Partial<BudgetItem>) => void;
  onDeleteBudgetItem: (id: string) => void;
  onAddIncomeItem: () => void;
  onUpdateIncomeItem: (id: string, patch: Partial<IncomeItem>) => void;
  onDeleteIncomeItem: (id: string) => void;
}

const CURRENCIES: Currency[] = ['ARS', 'USD'];

export default function FinanzasView({
  budgetItems, incomeItems, onAddBudgetItem, onUpdateBudgetItem, onDeleteBudgetItem,
  onAddIncomeItem, onUpdateIncomeItem, onDeleteIncomeItem,
}: Props) {
  const summaries = useMemo(() => {
    return CURRENCIES.map((cur) => {
      const gastos = budgetItems.filter((b) => b.currency === cur).reduce((a, b) => a + (Number(b.spent) || 0), 0);
      const presupuesto = budgetItems.filter((b) => b.currency === cur).reduce((a, b) => a + (Number(b.budget) || 0), 0);
      const ingresos = incomeItems.filter((i) => i.currency === cur).reduce((a, i) => a + (Number(i.amount) || 0), 0);
      const saldo = ingresos - gastos;
      const present = budgetItems.some((b) => b.currency === cur) || incomeItems.some((i) => i.currency === cur);
      return { currency: cur, gastos, presupuesto, ingresos, saldo, present };
    }).filter((s) => s.present);
  }, [budgetItems, incomeItems]);

  return (
    <div>
      <p style={{ maxWidth: 640, color: 'var(--color-neutral-700)', marginTop: 0 }}>
        Cargá tus gastos fijos con su presupuesto mensual y tus ingresos — el saldo se calcula solo.
      </p>

      {summaries.length > 0 && (
        <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', marginBottom: 'var(--space-5)' }}>
          {summaries.map((s) => {
            const good = s.saldo >= 0;
            const color = good ? 'var(--color-success-600)' : 'var(--color-danger-600)';
            const colorBg = good ? 'var(--color-success-100)' : 'var(--color-danger-100)';
            return (
              <div
                className="stat-card" key={s.currency}
                style={{ minWidth: 240, '--stat-color': color, '--stat-color-bg': colorBg } as React.CSSProperties}
              >
                <div className="stat-icon">{good ? <Wallet size={17} /> : <TrendingDown size={17} />}</div>
                <div className="card-kicker">Saldo del mes ({s.currency})</div>
                <div className="card-title" style={{ fontSize: 28, color: good ? 'var(--color-success-700)' : 'var(--color-danger-700)' }}>
                  {fmtMoney(s.saldo, s.currency)}
                </div>
                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 6 }}>
                  <span>Ingresos: <strong>{fmtMoney(s.ingresos, s.currency)}</strong></span>
                  <span>Gastado: <strong>{fmtMoney(s.gastos, s.currency)}</strong></span>
                  <span>Presupuestado: <strong>{fmtMoney(s.presupuesto, s.currency)}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ---- Gastos ---- */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 'var(--space-3)', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', margin: 0 }}>Gastos</h2>
        <button className="btn btn-primary" onClick={onAddBudgetItem}>+ Nuevo gasto</button>
      </div>
      <div style={{ overflowX: 'auto', marginBottom: 'var(--space-5)' }}>
        <table className="table" style={{ width: '100%', minWidth: 640 }}>
          <thead>
            <tr>
              <th>Categoría</th>
              <th>Presupuesto</th>
              <th>Gastado</th>
              <th>Diferencia</th>
              <th>Moneda</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {budgetItems.map((b) => {
              const diff = (Number(b.budget) || 0) - (Number(b.spent) || 0);
              return (
                <tr key={b.id}>
                  <td><input className="input" type="text" style={{ padding: '4px 6px', minWidth: 160 }} value={b.category} onChange={(e) => onUpdateBudgetItem(b.id, { category: e.target.value })} /></td>
                  <td><input className="input" type="number" style={{ padding: '4px 6px', width: 110 }} value={b.budget} onChange={(e) => onUpdateBudgetItem(b.id, { budget: Number(e.target.value) })} /></td>
                  <td><input className="input" type="number" style={{ padding: '4px 6px', width: 110 }} value={b.spent} onChange={(e) => onUpdateBudgetItem(b.id, { spent: Number(e.target.value) })} /></td>
                  <td style={diff < 0 ? { color: 'var(--color-danger-600)', fontWeight: 600 } : { color: 'var(--color-success-600)', fontWeight: 600 }}>
                    {fmtMoney(diff, b.currency)}
                  </td>
                  <td>
                    <select className="input" style={{ padding: '4px 6px' }} value={b.currency} onChange={(e) => onUpdateBudgetItem(b.id, { currency: e.target.value as Currency })}>
                      <option value="ARS">ARS</option>
                      <option value="USD">USD</option>
                    </select>
                  </td>
                  <td><button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger-700)' }} onClick={() => onDeleteBudgetItem(b.id)}>Borrar</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {budgetItems.length === 0 && <p style={{ color: 'var(--color-neutral-700)' }}>Todavía no cargaste gastos.</p>}

      {/* ---- Ingresos ---- */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 'var(--space-3)', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', margin: 0 }}>Ingresos</h2>
        <button className="btn btn-primary" onClick={onAddIncomeItem}>+ Nuevo ingreso</button>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table className="table" style={{ width: '100%', maxWidth: 560 }}>
          <thead>
            <tr>
              <th>Descripción</th>
              <th>Monto</th>
              <th>Moneda</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {incomeItems.map((i) => (
              <tr key={i.id}>
                <td><input className="input" type="text" style={{ padding: '4px 6px', minWidth: 160 }} value={i.description} onChange={(e) => onUpdateIncomeItem(i.id, { description: e.target.value })} /></td>
                <td><input className="input" type="number" style={{ padding: '4px 6px', width: 120 }} value={i.amount} onChange={(e) => onUpdateIncomeItem(i.id, { amount: Number(e.target.value) })} /></td>
                <td>
                  <select className="input" style={{ padding: '4px 6px' }} value={i.currency} onChange={(e) => onUpdateIncomeItem(i.id, { currency: e.target.value as Currency })}>
                    <option value="ARS">ARS</option>
                    <option value="USD">USD</option>
                  </select>
                </td>
                <td><button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger-700)' }} onClick={() => onDeleteIncomeItem(i.id)}>Borrar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {incomeItems.length === 0 && <p style={{ color: 'var(--color-neutral-700)' }}>Todavía no cargaste ingresos.</p>}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Wallet, TrendingDown } from 'lucide-react';
import type { Currency, FinanceLineItem, Operation } from '../lib/types';
import { fmtMoney, monthLabel, todayStr } from '../lib/calculations';
import { commissionsByMonth, FINANCE_RANGE_END, FINANCE_RANGE_START, lineAmount, monthsInRange, totalsByMonth } from '../lib/financeData';

interface Props {
  operations: Operation[];
  expenseLines: FinanceLineItem[];
  incomeLines: FinanceLineItem[];
  onSetExpenseAmount: (id: string, ym: string, value: number) => void;
  onUpdateExpenseLine: (id: string, patch: Partial<Pick<FinanceLineItem, 'label' | 'currency'>>) => void;
  onAddExpenseLine: () => void;
  onDeleteExpenseLine: (id: string) => void;
  onSetIncomeAmount: (id: string, ym: string, value: number) => void;
  onUpdateIncomeLine: (id: string, patch: Partial<Pick<FinanceLineItem, 'label' | 'currency'>>) => void;
  onAddIncomeLine: () => void;
  onDeleteIncomeLine: (id: string) => void;
}

const CURRENCIES: Currency[] = ['ARS', 'USD'];
const MONTHS = monthsInRange(FINANCE_RANGE_START, FINANCE_RANGE_END);

export default function FinanzasView({
  operations, expenseLines, incomeLines,
  onSetExpenseAmount, onUpdateExpenseLine, onAddExpenseLine, onDeleteExpenseLine,
  onSetIncomeAmount, onUpdateIncomeLine, onAddIncomeLine, onDeleteIncomeLine,
}: Props) {
  const todayYm = todayStr().slice(0, 7);
  const [activeYm, setActiveYm] = useState(MONTHS.includes(todayYm) ? todayYm : MONTHS[0]);

  const expenseTotals = useMemo(() => totalsByMonth(expenseLines, [activeYm])[activeYm], [expenseLines, activeYm]);
  const manualIncomeTotals = useMemo(() => totalsByMonth(incomeLines, [activeYm])[activeYm], [incomeLines, activeYm]);
  const commissions = useMemo(() => commissionsByMonth(operations, [activeYm])[activeYm], [operations, activeYm]);

  const incomeTotals: Record<Currency, number> = {
    ARS: manualIncomeTotals.ARS + commissions.ARS,
    USD: manualIncomeTotals.USD + commissions.USD,
  };

  const summary = CURRENCIES.map((cur) => ({
    currency: cur,
    ingresos: incomeTotals[cur],
    gastos: expenseTotals[cur],
    saldo: incomeTotals[cur] - expenseTotals[cur],
    present: incomeTotals[cur] > 0 || expenseTotals[cur] > 0,
  })).filter((s) => s.present);

  return (
    <div>
      <p style={{ maxWidth: 620, color: 'var(--color-neutral-700)', marginTop: 0 }}>
        Desglose mes a mes, de Agosto 2026 a Agosto 2027 — una solapa por mes. Gastos fijos del hogar +
        ingresos (comisiones cobradas, automático, más lo que cargues a mano). El saldo se calcula solo, por moneda.
      </p>

      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8, marginBottom: 'var(--space-4)' }}>
        {MONTHS.map((ym) => (
          <button
            key={ym}
            className={`btn ${ym === activeYm ? 'btn-primary' : 'btn-ghost'}`}
            style={{ padding: '8px 14px', whiteSpace: 'nowrap', flexShrink: 0 }}
            onClick={() => setActiveYm(ym)}
          >
            {monthLabel(ym)}
          </button>
        ))}
      </div>

      {summary.length > 0 && (
        <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', marginBottom: 'var(--space-5)' }}>
          {summary.map((s) => {
            const good = s.saldo >= 0;
            return (
              <div
                className="stat-card" key={s.currency}
                style={{ minWidth: 240, '--stat-color': good ? 'var(--color-success-600)' : 'var(--color-danger-600)', '--stat-color-bg': good ? 'var(--color-success-100)' : 'var(--color-danger-100)' } as React.CSSProperties}
              >
                <div className="stat-icon">{good ? <Wallet size={17} /> : <TrendingDown size={17} />}</div>
                <div className="card-kicker">Saldo de {monthLabel(activeYm)} ({s.currency})</div>
                <div className="card-title" style={{ fontSize: 28, color: good ? 'var(--color-success-700)' : 'var(--color-danger-700)' }}>
                  {fmtMoney(s.saldo, s.currency)}
                </div>
                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 6 }}>
                  <span>Ingresos: <strong>{fmtMoney(s.ingresos, s.currency)}</strong></span>
                  <span>Gastos: <strong>{fmtMoney(s.gastos, s.currency)}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ---- Gastos fijos ---- */}
      <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: 'var(--space-3)' }}>Gastos — {monthLabel(activeYm)}</h2>
      <div style={{ overflowX: 'auto', marginBottom: 'var(--space-3)' }}>
        <table className="table" style={{ width: '100%', maxWidth: 620 }}>
          <thead>
            <tr>
              <th>Categoría</th>
              <th style={{ width: 100 }}>Monto</th>
              <th style={{ width: 82 }}>Moneda</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {expenseLines.map((item) => (
              <tr key={item.id}>
                <td>
                  {item.fixed
                    ? <strong>{item.label}</strong>
                    : <input className="input" type="text" style={{ padding: '4px 6px', minWidth: 150 }} value={item.label} onChange={(e) => onUpdateExpenseLine(item.id, { label: e.target.value })} placeholder="Categoría…" />}
                </td>
                <td>
                  <input
                    className="input" type="number" style={{ padding: '4px 6px', width: 110 }}
                    value={lineAmount(item, activeYm) || ''}
                    placeholder="0"
                    onChange={(e) => onSetExpenseAmount(item.id, activeYm, Number(e.target.value))}
                  />
                </td>
                <td>
                  <select className="input" style={{ padding: '4px 6px' }} value={item.currency} onChange={(e) => onUpdateExpenseLine(item.id, { currency: e.target.value as Currency })}>
                    <option value="ARS">ARS</option>
                    <option value="USD">USD</option>
                  </select>
                </td>
                <td>
                  {!item.fixed && (
                    <button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger-700)' }} onClick={() => onDeleteExpenseLine(item.id)}>Borrar</button>
                  )}
                </td>
              </tr>
            ))}
            {CURRENCIES.map((cur) => (
              <tr key={'tot-gastos-' + cur} style={{ background: 'var(--color-neutral-100)' }}>
                <td style={{ fontWeight: 700 }}>Total gastos ({cur})</td>
                <td colSpan={3} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{fmtMoney(expenseTotals[cur], cur)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="btn btn-secondary" style={{ marginBottom: 'var(--space-5)' }} onClick={onAddExpenseLine}>+ Agregar otro gasto</button>

      {/* ---- Ingresos ---- */}
      <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: 'var(--space-3)' }}>Ingresos — {monthLabel(activeYm)}</h2>
      <div style={{ overflowX: 'auto', marginBottom: 'var(--space-3)' }}>
        <table className="table" style={{ width: '100%', maxWidth: 620 }}>
          <thead>
            <tr>
              <th>Ingreso</th>
              <th style={{ width: 100 }}>Monto</th>
              <th style={{ width: 82 }}>Moneda</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {CURRENCIES.map((cur) => (
              <tr key={'com-' + cur}>
                <td>Comisiones cobradas <span className="tag tag-info" style={{ marginLeft: 4 }}>auto</span></td>
                <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-neutral-600)' }}>{fmtMoney(commissions[cur], cur)}</td>
                <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{cur}</td>
                <td />
              </tr>
            ))}
            {incomeLines.map((item) => (
              <tr key={item.id}>
                <td>
                  <input className="input" type="text" style={{ padding: '4px 6px', minWidth: 150 }} value={item.label} onChange={(e) => onUpdateIncomeLine(item.id, { label: e.target.value })} placeholder="Descripción…" />
                </td>
                <td>
                  <input
                    className="input" type="number" style={{ padding: '4px 6px', width: 110 }}
                    value={lineAmount(item, activeYm) || ''}
                    placeholder="0"
                    onChange={(e) => onSetIncomeAmount(item.id, activeYm, Number(e.target.value))}
                  />
                </td>
                <td>
                  <select className="input" style={{ padding: '4px 6px' }} value={item.currency} onChange={(e) => onUpdateIncomeLine(item.id, { currency: e.target.value as Currency })}>
                    <option value="ARS">ARS</option>
                    <option value="USD">USD</option>
                  </select>
                </td>
                <td>
                  <button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger-700)' }} onClick={() => onDeleteIncomeLine(item.id)}>Borrar</button>
                </td>
              </tr>
            ))}
            {CURRENCIES.map((cur) => (
              <tr key={'tot-ing-' + cur} style={{ background: 'var(--color-neutral-100)' }}>
                <td style={{ fontWeight: 700 }}>Total ingresos ({cur})</td>
                <td colSpan={3} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{fmtMoney(incomeTotals[cur], cur)}</td>
              </tr>
            ))}
            {CURRENCIES.map((cur) => {
              const saldo = incomeTotals[cur] - expenseTotals[cur];
              const good = saldo >= 0;
              return (
                <tr key={'saldo-' + cur}>
                  <td style={{ fontWeight: 700 }}>Saldo ({cur})</td>
                  <td colSpan={3} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: good ? 'var(--color-success-700)' : 'var(--color-danger-700)' }}>
                    {fmtMoney(saldo, cur)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button className="btn btn-secondary" onClick={onAddIncomeLine}>+ Agregar otro ingreso</button>
    </div>
  );
}

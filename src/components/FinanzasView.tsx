import { useMemo, useState } from 'react';
import { Wallet, TrendingDown } from 'lucide-react';
import type { Currency, FinanceLineItem, MonthExtraItem, Operation } from '../lib/types';
import { fmtMoney, monthLabel, todayStr } from '../lib/calculations';
import {
  commissionsByMonth, FINANCE_RANGE_END, FINANCE_RANGE_START, lineAmount, lineBudget,
  monthFlow, monthsInRange, sumExtras, totalsByMonth,
} from '../lib/financeData';

interface Props {
  operations: Operation[];
  expenseLines: FinanceLineItem[];
  incomeLines: FinanceLineItem[];
  extraExpensesByMonth: Record<string, MonthExtraItem[]>;
  extraIncomeByMonth: Record<string, MonthExtraItem[]>;
  onSetExpenseAmount: (id: string, ym: string, value: number) => void;
  onSetExpenseBudget: (id: string, ym: string, value: number) => void;
  onUpdateExpenseLine: (id: string, patch: Partial<Pick<FinanceLineItem, 'currency'>>) => void;
  onSetIncomeAmount: (id: string, ym: string, value: number) => void;
  onUpdateIncomeLine: (id: string, patch: Partial<Pick<FinanceLineItem, 'currency'>>) => void;
  onAddExtraExpense: (ym: string) => void;
  onUpdateExtraExpense: (ym: string, id: string, patch: Partial<Omit<MonthExtraItem, 'id'>>) => void;
  onDeleteExtraExpense: (ym: string, id: string) => void;
  onAddExtraIncome: (ym: string) => void;
  onUpdateExtraIncome: (ym: string, id: string, patch: Partial<Omit<MonthExtraItem, 'id'>>) => void;
  onDeleteExtraIncome: (ym: string, id: string) => void;
}

const CURRENCIES: Currency[] = ['ARS', 'USD'];
const MONTHS = monthsInRange(FINANCE_RANGE_START, FINANCE_RANGE_END);
const CURRENCY_OPTIONS = (
  <>
    <option value="ARS">ARS</option>
    <option value="USD">USD</option>
  </>
);

export default function FinanzasView({
  operations, expenseLines, incomeLines, extraExpensesByMonth, extraIncomeByMonth,
  onSetExpenseAmount, onSetExpenseBudget, onUpdateExpenseLine,
  onSetIncomeAmount, onUpdateIncomeLine,
  onAddExtraExpense, onUpdateExtraExpense, onDeleteExtraExpense,
  onAddExtraIncome, onUpdateExtraIncome, onDeleteExtraIncome,
}: Props) {
  const todayYm = todayStr().slice(0, 7);
  const [activeYm, setActiveYm] = useState(MONTHS.includes(todayYm) ? todayYm : MONTHS[0]);

  const activeExtraExpenses = useMemo(() => extraExpensesByMonth[activeYm] ?? [], [extraExpensesByMonth, activeYm]);
  const activeExtraIncome = useMemo(() => extraIncomeByMonth[activeYm] ?? [], [extraIncomeByMonth, activeYm]);

  const expenseTotals = useMemo(() => {
    const fixed = totalsByMonth(expenseLines, [activeYm])[activeYm];
    const extra = sumExtras(activeExtraExpenses);
    return { ARS: fixed.ARS + extra.ARS, USD: fixed.USD + extra.USD };
  }, [expenseLines, activeExtraExpenses, activeYm]);

  const commissions = useMemo(() => commissionsByMonth(operations, [activeYm])[activeYm], [operations, activeYm]);

  const incomeTotals = useMemo(() => {
    const fixed = totalsByMonth(incomeLines, [activeYm])[activeYm];
    const extra = sumExtras(activeExtraIncome);
    return {
      ARS: fixed.ARS + extra.ARS + commissions.ARS,
      USD: fixed.USD + extra.USD + commissions.USD,
    };
  }, [incomeLines, activeExtraIncome, commissions, activeYm]);

  // Saldo acumulado: arrastra el resultado de cada mes al siguiente, desde el inicio del rango hasta el mes activo.
  const cumulativeSaldo = useMemo(() => {
    let running: Record<Currency, number> = { ARS: 0, USD: 0 };
    const activeIdx = MONTHS.indexOf(activeYm);
    for (let i = 0; i <= activeIdx; i++) {
      const ym = MONTHS[i];
      const flow = monthFlow(
        ym, expenseLines, incomeLines, operations,
        extraExpensesByMonth[ym] ?? [], extraIncomeByMonth[ym] ?? [],
      );
      running = {
        ARS: running.ARS + flow.ingresos.ARS - flow.gastos.ARS,
        USD: running.USD + flow.ingresos.USD - flow.gastos.USD,
      };
    }
    return running;
  }, [activeYm, expenseLines, incomeLines, operations, extraExpensesByMonth, extraIncomeByMonth]);

  const summary = CURRENCIES.map((cur) => ({
    currency: cur,
    ingresos: incomeTotals[cur],
    gastos: expenseTotals[cur],
    saldoMes: incomeTotals[cur] - expenseTotals[cur],
    saldoAcumulado: cumulativeSaldo[cur],
    present: incomeTotals[cur] > 0 || expenseTotals[cur] > 0 || cumulativeSaldo[cur] !== 0,
  })).filter((s) => s.present);

  return (
    <div>
      <p style={{ maxWidth: 640, color: 'var(--color-neutral-700)', marginTop: 0 }}>
        Desglose mes a mes, de Agosto 2026 a Agosto 2027 — una solapa por mes. Los ítems fijos son siempre los
        mismos; lo que agregás como "otro gasto/ingreso" queda solo en ese mes. El saldo se acumula y pasa
        automáticamente al mes siguiente.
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
            const good = s.saldoAcumulado >= 0;
            return (
              <div
                className="stat-card" key={s.currency}
                style={{ minWidth: 260, '--stat-color': good ? 'var(--color-success-600)' : 'var(--color-danger-600)', '--stat-color-bg': good ? 'var(--color-success-100)' : 'var(--color-danger-100)' } as React.CSSProperties}
              >
                <div className="stat-icon">{good ? <Wallet size={17} /> : <TrendingDown size={17} />}</div>
                <div className="card-kicker">Saldo acumulado a {monthLabel(activeYm)} ({s.currency})</div>
                <div className="card-title" style={{ fontSize: 28, color: good ? 'var(--color-success-700)' : 'var(--color-danger-700)' }}>
                  {fmtMoney(s.saldoAcumulado, s.currency)}
                </div>
                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 6 }}>
                  <span>Saldo de este mes: <strong>{fmtMoney(s.saldoMes, s.currency)}</strong></span>
                  <span>Ingresos: <strong>{fmtMoney(s.ingresos, s.currency)}</strong></span>
                  <span>Gastos: <strong>{fmtMoney(s.gastos, s.currency)}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ---- Gastos fijos ---- */}
      <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: 'var(--space-3)' }}>Gastos fijos — {monthLabel(activeYm)}</h2>
      <div style={{ overflowX: 'auto', marginBottom: 'var(--space-3)' }}>
        <table className="table" style={{ width: '100%', maxWidth: 720 }}>
          <thead>
            <tr>
              <th>Categoría</th>
              <th style={{ width: 100 }}>Presupuesto</th>
              <th style={{ width: 100 }}>Gastado</th>
              <th style={{ width: 100 }}>Diferencia</th>
              <th style={{ width: 82 }}>Moneda</th>
            </tr>
          </thead>
          <tbody>
            {expenseLines.map((item) => {
              const budget = lineBudget(item, activeYm);
              const spent = lineAmount(item, activeYm);
              const diff = budget - spent;
              return (
                <tr key={item.id}>
                  <td><strong>{item.label}</strong></td>
                  <td>
                    <input
                      className="input" type="number" style={{ padding: '4px 6px', width: 100 }}
                      value={budget || ''} placeholder="0"
                      onChange={(e) => onSetExpenseBudget(item.id, activeYm, Number(e.target.value))}
                    />
                  </td>
                  <td>
                    <input
                      className="input" type="number" style={{ padding: '4px 6px', width: 100 }}
                      value={spent || ''} placeholder="0"
                      onChange={(e) => onSetExpenseAmount(item.id, activeYm, Number(e.target.value))}
                    />
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: budget === 0 ? 'var(--color-neutral-500)' : diff < 0 ? 'var(--color-danger-700)' : 'var(--color-success-700)' }}>
                    {budget === 0 ? '—' : fmtMoney(diff, item.currency)}
                  </td>
                  <td>
                    <select className="input" style={{ padding: '4px 6px' }} value={item.currency} onChange={(e) => onUpdateExpenseLine(item.id, { currency: e.target.value as Currency })}>
                      {CURRENCY_OPTIONS}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, marginBottom: 'var(--space-2)' }}>Otros gastos de {monthLabel(activeYm)}</h3>
      <div style={{ overflowX: 'auto', marginBottom: 'var(--space-3)' }}>
        <table className="table" style={{ width: '100%', maxWidth: 620 }}>
          <thead>
            <tr>
              <th>Descripción</th>
              <th style={{ width: 100 }}>Monto</th>
              <th style={{ width: 82 }}>Moneda</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {activeExtraExpenses.map((item) => (
              <tr key={item.id}>
                <td>
                  <input className="input" type="text" style={{ padding: '4px 6px', minWidth: 150 }} value={item.label} placeholder="Descripción…" onChange={(e) => onUpdateExtraExpense(activeYm, item.id, { label: e.target.value })} />
                </td>
                <td>
                  <input className="input" type="number" style={{ padding: '4px 6px', width: 100 }} value={item.amount || ''} placeholder="0" onChange={(e) => onUpdateExtraExpense(activeYm, item.id, { amount: Number(e.target.value) })} />
                </td>
                <td>
                  <select className="input" style={{ padding: '4px 6px' }} value={item.currency} onChange={(e) => onUpdateExtraExpense(activeYm, item.id, { currency: e.target.value as Currency })}>
                    {CURRENCY_OPTIONS}
                  </select>
                </td>
                <td>
                  <button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger-700)' }} onClick={() => onDeleteExtraExpense(activeYm, item.id)}>Borrar</button>
                </td>
              </tr>
            ))}
            {activeExtraExpenses.length === 0 && (
              <tr><td colSpan={4} style={{ color: 'var(--color-neutral-500)', fontSize: 13 }}>Nada cargado este mes.</td></tr>
            )}
            {CURRENCIES.map((cur) => (
              <tr key={'tot-gastos-' + cur} style={{ background: 'var(--color-neutral-100)' }}>
                <td style={{ fontWeight: 700 }}>Total gastos ({cur})</td>
                <td colSpan={3} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{fmtMoney(expenseTotals[cur], cur)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="btn btn-secondary" style={{ marginBottom: 'var(--space-5)' }} onClick={() => onAddExtraExpense(activeYm)}>+ Agregar gasto de este mes</button>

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
                <td><strong>{item.label}</strong></td>
                <td>
                  <input
                    className="input" type="number" style={{ padding: '4px 6px', width: 100 }}
                    value={lineAmount(item, activeYm) || ''} placeholder="0"
                    onChange={(e) => onSetIncomeAmount(item.id, activeYm, Number(e.target.value))}
                  />
                </td>
                <td>
                  <select className="input" style={{ padding: '4px 6px' }} value={item.currency} onChange={(e) => onUpdateIncomeLine(item.id, { currency: e.target.value as Currency })}>
                    {CURRENCY_OPTIONS}
                  </select>
                </td>
                <td />
              </tr>
            ))}
            {activeExtraIncome.map((item) => (
              <tr key={item.id}>
                <td>
                  <input className="input" type="text" style={{ padding: '4px 6px', minWidth: 150 }} value={item.label} placeholder="Descripción…" onChange={(e) => onUpdateExtraIncome(activeYm, item.id, { label: e.target.value })} />
                </td>
                <td>
                  <input className="input" type="number" style={{ padding: '4px 6px', width: 100 }} value={item.amount || ''} placeholder="0" onChange={(e) => onUpdateExtraIncome(activeYm, item.id, { amount: Number(e.target.value) })} />
                </td>
                <td>
                  <select className="input" style={{ padding: '4px 6px' }} value={item.currency} onChange={(e) => onUpdateExtraIncome(activeYm, item.id, { currency: e.target.value as Currency })}>
                    {CURRENCY_OPTIONS}
                  </select>
                </td>
                <td>
                  <button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger-700)' }} onClick={() => onDeleteExtraIncome(activeYm, item.id)}>Borrar</button>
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
                  <td style={{ fontWeight: 700 }}>Saldo del mes ({cur})</td>
                  <td colSpan={3} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: good ? 'var(--color-success-700)' : 'var(--color-danger-700)' }}>
                    {fmtMoney(saldo, cur)}
                  </td>
                </tr>
              );
            })}
            {CURRENCIES.map((cur) => {
              const good = cumulativeSaldo[cur] >= 0;
              return (
                <tr key={'saldo-acum-' + cur} style={{ background: 'var(--color-primary-100)' }}>
                  <td style={{ fontWeight: 700 }}>Saldo acumulado ({cur})</td>
                  <td colSpan={3} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: good ? 'var(--color-success-700)' : 'var(--color-danger-700)' }}>
                    {fmtMoney(cumulativeSaldo[cur], cur)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button className="btn btn-secondary" onClick={() => onAddExtraIncome(activeYm)}>+ Agregar ingreso de este mes</button>
    </div>
  );
}

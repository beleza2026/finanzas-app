import { useMemo, useState } from 'react';
import { Wallet, TrendingDown } from 'lucide-react';
import type { Currency, FinanceLineItem, Operation } from '../lib/types';
import { fmtMoney, monthLabel } from '../lib/calculations';
import { commissionsByMonth, lastMonths, lineAmount, totalsByMonth } from '../lib/financeData';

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

export default function FinanzasView({
  operations, expenseLines, incomeLines,
  onSetExpenseAmount, onUpdateExpenseLine, onAddExpenseLine, onDeleteExpenseLine,
  onSetIncomeAmount, onUpdateIncomeLine, onAddIncomeLine, onDeleteIncomeLine,
}: Props) {
  const [windowSize, setWindowSize] = useState<6 | 12>(6);
  const months = useMemo(() => lastMonths(windowSize), [windowSize]);
  const currentYm = months[months.length - 1];

  const expenseTotals = useMemo(() => totalsByMonth(expenseLines, months), [expenseLines, months]);
  const manualIncomeTotals = useMemo(() => totalsByMonth(incomeLines, months), [incomeLines, months]);
  const commissions = useMemo(() => commissionsByMonth(operations, months), [operations, months]);

  const incomeTotals = useMemo(() => {
    const out: Record<string, Record<Currency, number>> = {};
    months.forEach((ym) => {
      out[ym] = {
        ARS: manualIncomeTotals[ym].ARS + commissions[ym].ARS,
        USD: manualIncomeTotals[ym].USD + commissions[ym].USD,
      };
    });
    return out;
  }, [months, manualIncomeTotals, commissions]);

  const currentSummary = CURRENCIES.map((cur) => ({
    currency: cur,
    ingresos: incomeTotals[currentYm][cur],
    gastos: expenseTotals[currentYm][cur],
    saldo: incomeTotals[currentYm][cur] - expenseTotals[currentYm][cur],
    present: incomeTotals[currentYm][cur] > 0 || expenseTotals[currentYm][cur] > 0,
  })).filter((s) => s.present);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
        <p style={{ maxWidth: 620, color: 'var(--color-neutral-700)', margin: 0 }}>
          Desglose mes a mes: gastos fijos del hogar + ingresos (comisiones cobradas, automático, más lo que
          cargues a mano). El saldo se calcula solo, por moneda.
        </p>
        <div className="seg">
          <div className={`seg-opt ${windowSize === 6 ? 'active' : ''}`} onClick={() => setWindowSize(6)}>6 meses</div>
          <div className={`seg-opt ${windowSize === 12 ? 'active' : ''}`} onClick={() => setWindowSize(12)}>12 meses</div>
        </div>
      </div>

      {currentSummary.length > 0 && (
        <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', marginBottom: 'var(--space-5)' }}>
          {currentSummary.map((s) => {
            const good = s.saldo >= 0;
            return (
              <div
                className="stat-card" key={s.currency}
                style={{ minWidth: 240, '--stat-color': good ? 'var(--color-success-600)' : 'var(--color-danger-600)', '--stat-color-bg': good ? 'var(--color-success-100)' : 'var(--color-danger-100)' } as React.CSSProperties}
              >
                <div className="stat-icon">{good ? <Wallet size={17} /> : <TrendingDown size={17} />}</div>
                <div className="card-kicker">Saldo de {monthLabel(currentYm)} ({s.currency})</div>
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

      <div style={{ overflowX: 'auto', marginBottom: 'var(--space-3)' }}>
        <table className="table" style={{ width: '100%', minWidth: 260 + months.length * 110 }}>
          <thead>
            <tr>
              <th style={{ minWidth: 170 }}>Gasto fijo</th>
              <th style={{ width: 82 }}>Mon.</th>
              {months.map((ym) => (
                <th key={ym} style={{ width: 100, background: ym === currentYm ? 'var(--color-primary-200)' : undefined }}>
                  {monthLabel(ym)}
                </th>
              ))}
              <th style={{ width: 70 }} />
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
                  <select className="input" style={{ padding: '4px 6px' }} value={item.currency} onChange={(e) => onUpdateExpenseLine(item.id, { currency: e.target.value as Currency })}>
                    <option value="ARS">ARS</option>
                    <option value="USD">USD</option>
                  </select>
                </td>
                {months.map((ym) => (
                  <td key={ym} style={{ background: ym === currentYm ? 'var(--color-primary-100)' : undefined }}>
                    <input
                      className="input" type="number" style={{ padding: '4px 6px', width: 92 }}
                      value={lineAmount(item, ym) || ''}
                      placeholder="0"
                      onChange={(e) => onSetExpenseAmount(item.id, ym, Number(e.target.value))}
                    />
                  </td>
                ))}
                <td>
                  {!item.fixed && (
                    <button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger-700)' }} onClick={() => onDeleteExpenseLine(item.id)}>Borrar</button>
                  )}
                </td>
              </tr>
            ))}
            {CURRENCIES.map((cur) => (
              <tr key={'tot-gastos-' + cur} style={{ background: 'var(--color-neutral-100)' }}>
                <td colSpan={2} style={{ fontWeight: 700 }}>Total gastos ({cur})</td>
                {months.map((ym) => (
                  <td key={ym} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                    {fmtMoney(expenseTotals[ym][cur], cur)}
                  </td>
                ))}
                <td />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="btn btn-secondary" style={{ marginBottom: 'var(--space-5)' }} onClick={onAddExpenseLine}>+ Agregar otro gasto</button>

      <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: 'var(--space-3)' }}>Ingresos</h2>
      <div style={{ overflowX: 'auto', marginBottom: 'var(--space-3)' }}>
        <table className="table" style={{ width: '100%', minWidth: 260 + months.length * 110 }}>
          <thead>
            <tr>
              <th style={{ minWidth: 170 }}>Ingreso</th>
              <th style={{ width: 82 }}>Mon.</th>
              {months.map((ym) => (
                <th key={ym} style={{ width: 100, background: ym === currentYm ? 'var(--color-primary-200)' : undefined }}>
                  {monthLabel(ym)}
                </th>
              ))}
              <th style={{ width: 70 }} />
            </tr>
          </thead>
          <tbody>
            {CURRENCIES.map((cur) => (
              <tr key={'com-' + cur}>
                <td>
                  Comisiones cobradas <span className="tag tag-info" style={{ marginLeft: 4 }}>auto</span>
                </td>
                <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{cur}</td>
                {months.map((ym) => (
                  <td key={ym} style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-neutral-600)', background: ym === currentYm ? 'var(--color-primary-100)' : undefined }}>
                    {fmtMoney(commissions[ym][cur], cur)}
                  </td>
                ))}
                <td />
              </tr>
            ))}
            {incomeLines.map((item) => (
              <tr key={item.id}>
                <td>
                  <input className="input" type="text" style={{ padding: '4px 6px', minWidth: 150 }} value={item.label} onChange={(e) => onUpdateIncomeLine(item.id, { label: e.target.value })} placeholder="Descripción…" />
                </td>
                <td>
                  <select className="input" style={{ padding: '4px 6px' }} value={item.currency} onChange={(e) => onUpdateIncomeLine(item.id, { currency: e.target.value as Currency })}>
                    <option value="ARS">ARS</option>
                    <option value="USD">USD</option>
                  </select>
                </td>
                {months.map((ym) => (
                  <td key={ym} style={{ background: ym === currentYm ? 'var(--color-primary-100)' : undefined }}>
                    <input
                      className="input" type="number" style={{ padding: '4px 6px', width: 92 }}
                      value={lineAmount(item, ym) || ''}
                      placeholder="0"
                      onChange={(e) => onSetIncomeAmount(item.id, ym, Number(e.target.value))}
                    />
                  </td>
                ))}
                <td>
                  <button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger-700)' }} onClick={() => onDeleteIncomeLine(item.id)}>Borrar</button>
                </td>
              </tr>
            ))}
            {CURRENCIES.map((cur) => (
              <tr key={'tot-ing-' + cur} style={{ background: 'var(--color-neutral-100)' }}>
                <td colSpan={2} style={{ fontWeight: 700 }}>Total ingresos ({cur})</td>
                {months.map((ym) => (
                  <td key={ym} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                    {fmtMoney(incomeTotals[ym][cur], cur)}
                  </td>
                ))}
                <td />
              </tr>
            ))}
            {CURRENCIES.map((cur) => {
              return (
                <tr key={'saldo-' + cur}>
                  <td colSpan={2} style={{ fontWeight: 700 }}>Saldo ({cur})</td>
                  {months.map((ym) => {
                    const saldo = incomeTotals[ym][cur] - expenseTotals[ym][cur];
                    const good = saldo >= 0;
                    return (
                      <td key={ym} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: good ? 'var(--color-success-700)' : 'var(--color-danger-700)' }}>
                        {fmtMoney(saldo, cur)}
                      </td>
                    );
                  })}
                  <td />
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

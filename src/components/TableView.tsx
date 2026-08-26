import { useMemo } from 'react';
import type { Currency, CurrencyFilter, Market, Operation, OperationStatus, ProbScenario, SortDir, SortField } from '../lib/types';
import {
  fmtMoney, getChecklist, grossCommission, isOverdue, isUpcoming, MARKET_LABELS, netCommission, passesFilters,
  STATUS_LABELS, TYPE_LABELS, weightedIncome,
} from '../lib/calculations';

interface Props {
  operations: Operation[];
  marketFilter: 'all' | Market;
  probMin: ProbScenario;
  tableCurrencyFilter: CurrencyFilter;
  sortField: SortField;
  sortDir: SortDir;
  onSortByProb: () => void;
  onSortByDate: () => void;
  onOpenDetail: (op: Operation) => void;
  onDeleteOp: (id: string) => void;
  onUpdateOp: (id: string, patch: Partial<Operation>) => void;
}

const STATUS_OPTIONS: OperationStatus[] = ['en_curso', 'negociacion', 'reservado', 'cobrada', 'caido'];
const CURRENCIES: Currency[] = ['ARS', 'USD'];

const STATUS_COLORS: Record<OperationStatus, string> = {
  en_curso: 'var(--color-info-600)',
  negociacion: 'var(--color-warning-600)',
  reservado: 'var(--color-secondary-600)',
  cobrada: 'var(--color-success-600)',
  caido: 'var(--color-danger-600)',
};

export default function TableView({
  operations, marketFilter, probMin, tableCurrencyFilter,
  sortField, sortDir, onSortByProb, onSortByDate, onOpenDetail, onDeleteOp, onUpdateOp,
}: Props) {
  const filtered = useMemo(
    () => operations.filter((o) => passesFilters(o, marketFilter, probMin)),
    [operations, marketFilter, probMin],
  );
  const tableOps = useMemo(
    () => filtered.filter((o) => tableCurrencyFilter === 'all' || o.currency === tableCurrencyFilter),
    [filtered, tableCurrencyFilter],
  );
  const sortedOps = useMemo(() => {
    return [...tableOps].sort((a, b) => {
      let av: string | number;
      let bv: string | number;
      if (sortField === 'probabilityPct') {
        av = Number(a.probabilityPct) || 0;
        bv = Number(b.probabilityPct) || 0;
      } else {
        av = a.expectedDate || '';
        bv = b.expectedDate || '';
      }
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [tableOps, sortField, sortDir]);

  const tableTotalsByCurrency = useMemo(
    () =>
      CURRENCIES.map((cur) => {
        const list = tableOps.filter((o) => o.currency === cur);
        return {
          currency: cur,
          present: list.length > 0,
          optimistaFmt: fmtMoney(list.reduce((a, o) => a + (o.status === 'caido' ? 0 : netCommission(o)), 0), cur),
          realistaFmt: fmtMoney(list.reduce((a, o) => a + weightedIncome(o), 0), cur),
        };
      }).filter((t) => t.present),
    [tableOps],
  );

  const sortProbArrow = sortField === 'probabilityPct' ? (sortDir === 'asc' ? '▲' : '▼') : '';
  const sortDateArrow = sortField === 'expectedDate' ? (sortDir === 'asc' ? '▲' : '▼') : '';

  return (
    <div>
      <div style={{ overflowX: 'auto' }}>
        <table className="table" style={{ width: '100%', minWidth: 1300 }}>
          <thead>
            <tr>
              <th>Propiedad</th>
              <th>Propietario</th>
              <th>Tipo</th>
              <th>Mercado</th>
              <th>Valor</th>
              <th>% Com.</th>
              <th>Comisión bruta</th>
              <th>% Martillero</th>
              <th>Comisión neta</th>
              <th style={{ cursor: 'pointer' }} onClick={onSortByProb}>Prob% {sortProbArrow}</th>
              <th style={{ cursor: 'pointer' }} onClick={onSortByDate}>Fecha est. {sortDateArrow}</th>
              <th>Estado</th>
              <th>Ingreso ponderado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {sortedOps.map((op) => {
              const overdue = isOverdue(op);
              const upcoming = !overdue && isUpcoming(op);
              const rowStyle = op.status === 'caido' ? { opacity: 0.5 } : overdue ? { background: 'var(--color-danger-100)' } : {};
              return (
                <tr key={op.id} style={rowStyle}>
                  <td onClick={() => onOpenDetail(op)} style={{ cursor: 'pointer' }}>
                    {op.name}
                    {overdue && <span className="tag tag-accent" style={{ marginLeft: 6 }}>ATRASADA</span>}
                    {upcoming && <span className="tag tag-warning" style={{ marginLeft: 6 }}>PRÓXIMA</span>}
                    {op.status !== 'cobrada' && op.status !== 'caido' && (() => {
                      const list = getChecklist(op);
                      const done = list.filter((c) => c.done).length;
                      return <span className="tag" style={{ marginLeft: 6 }} title="Checklist de cierre">{done}/{list.length}</span>;
                    })()}
                  </td>
                  <td>{op.ownerName || '—'}</td>
                  <td>{TYPE_LABELS[op.type]}</td>
                  <td>{MARKET_LABELS[op.market]}</td>
                  <td>{fmtMoney(op.value, op.currency)}</td>
                  <td>
                    <input
                      className="input" type="number" min={0} max={100} style={{ width: 56, padding: '4px 6px' }}
                      value={op.commissionPct}
                      onChange={(e) => onUpdateOp(op.id, { commissionPct: Number(e.target.value) })}
                    />
                  </td>
                  <td>{fmtMoney(grossCommission(op), op.currency)}</td>
                  <td>
                    <input
                      className="input" type="number" min={0} max={100} style={{ width: 56, padding: '4px 6px' }}
                      value={op.agencyPct || 0}
                      onChange={(e) => onUpdateOp(op.id, { agencyPct: Number(e.target.value) })}
                    />
                  </td>
                  <td>{fmtMoney(netCommission(op), op.currency)}</td>
                  <td>
                    <input
                      className="input" type="number" min={0} max={100} style={{ width: 64, padding: '4px 6px' }}
                      value={op.probabilityPct}
                      onChange={(e) => onUpdateOp(op.id, { probabilityPct: Number(e.target.value) })}
                    />
                  </td>
                  <td>
                    <input
                      className="input" type="date" style={{ width: 150, padding: '4px 6px' }}
                      value={op.expectedDate}
                      onChange={(e) => onUpdateOp(op.id, { expectedDate: e.target.value })}
                    />
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 8, height: 8, borderRadius: 999, background: STATUS_COLORS[op.status], flexShrink: 0 }} />
                      <select
                        className="input" style={{ padding: '4px 6px' }}
                        value={op.status}
                        onChange={(e) => onUpdateOp(op.id, { status: e.target.value as OperationStatus })}
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td>{fmtMoney(weightedIncome(op), op.currency)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn btn-ghost" style={{ padding: '4px 8px' }} onClick={() => onOpenDetail(op)}>Ver</button>
                    <button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger-700)' }} onClick={() => onDeleteOp(op.id)}>Borrar</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="hr" style={{ marginTop: 'var(--space-4)', marginBottom: 'var(--space-3)' }} />
      <div style={{ display: 'flex', gap: 'var(--space-6)', flexWrap: 'wrap' }}>
        {tableTotalsByCurrency.map((t) => {
          const isArs = t.currency === 'ARS';
          const color = isArs ? 'var(--color-primary-600)' : 'var(--color-secondary-600)';
          const colorBg = isArs ? 'var(--color-primary-100)' : 'var(--color-secondary-100)';
          return (
            <div
              className="stat-card" key={t.currency}
              style={{ minWidth: 260, '--stat-color': color, '--stat-color-bg': colorBg } as React.CSSProperties}
            >
              <div className="card-kicker">Totales {t.currency}</div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                <span>Optimista: <strong style={{ fontFamily: 'var(--font-mono)' }}>{t.optimistaFmt}</strong></span>
                <span>Realista: <strong style={{ color: 'var(--color-secondary-700)', fontFamily: 'var(--font-mono)' }}>{t.realistaFmt}</strong></span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

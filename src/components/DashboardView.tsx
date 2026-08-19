import { useMemo } from 'react';
import type { Currency, Market, Operation, ProbScenario, RangeMonths } from '../lib/types';
import {
  addMonths, fmtMoney, isOverdue, monthLabel, netCommission, passesFilters, todayStr, weightedIncome, ymOf,
} from '../lib/calculations';

interface Props {
  operations: Operation[];
  marketFilter: 'all' | Market;
  probMin: ProbScenario;
  currency: Currency;
  rangeMonths: RangeMonths;
}

export default function DashboardView({ operations, marketFilter, probMin, currency, rangeMonths }: Props) {
  const today = todayStr();

  const filtered = useMemo(
    () => operations.filter((o) => passesFilters(o, marketFilter, probMin)),
    [operations, marketFilter, probMin],
  );

  const overdueCount = useMemo(() => operations.filter((o) => isOverdue(o, today)).length, [operations, today]);
  const activeOpsCount = useMemo(
    () => filtered.filter((o) => o.status !== 'caido' && o.status !== 'cobrada').length,
    [filtered],
  );

  const monthlySums = useMemo(() => {
    const curMonth = today.slice(0, 7);
    const months = Array.from({ length: rangeMonths }, (_, i) => addMonths(curMonth, i));
    return months.map((ym) => {
      let opt = 0;
      let real = 0;
      filtered.forEach((o) => {
        if (o.currency !== currency) return;
        if (o.status === 'caido') return;
        if (ymOf(o.expectedDate) !== ym) return;
        opt += netCommission(o);
        real += weightedIncome(o);
      });
      return { ym, opt, real };
    });
  }, [filtered, currency, rangeMonths, today]);

  const maxVal = Math.max(1, ...monthlySums.map((m) => Math.max(m.opt, m.real)));
  const monthlyBars = monthlySums.map((m) => ({
    label: monthLabel(m.ym),
    optHeightPct: Math.max(2, (m.opt / maxVal) * 100),
    realHeightPct: Math.max(2, (m.real / maxVal) * 100),
    optTitle: 'Optimista: ' + fmtMoney(m.opt, currency),
    realTitle: 'Realista: ' + fmtMoney(m.real, currency),
  }));

  const totalOptimista = monthlySums.reduce((a, m) => a + m.opt, 0);
  const totalRealista = monthlySums.reduce((a, m) => a + m.real, 0);

  return (
    <div>
      <div
        className="dash-cards"
        style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0,
          border: '2px solid var(--color-divider)', marginBottom: 'var(--space-5)',
        }}
      >
        <div className="card" style={{ borderRadius: 0, border: 'none', borderRight: '2px solid var(--color-divider)' }}>
          <div className="card-kicker">Optimista ({currency})</div>
          <div className="card-title" style={{ fontSize: 28 }}>{fmtMoney(totalOptimista, currency)}</div>
        </div>
        <div className="card" style={{ borderRadius: 0, border: 'none', borderRight: '2px solid var(--color-divider)' }}>
          <div className="card-kicker">Realista, ponderado ({currency})</div>
          <div className="card-title" style={{ fontSize: 28, color: 'var(--color-accent-700)' }}>{fmtMoney(totalRealista, currency)}</div>
        </div>
        <div className="card" style={{ borderRadius: 0, border: 'none', borderRight: '2px solid var(--color-divider)' }}>
          <div className="card-kicker">Operaciones activas</div>
          <div className="card-title" style={{ fontSize: 28 }}>{activeOpsCount}</div>
        </div>
        <div className="card" style={{ borderRadius: 0, border: 'none' }}>
          <div className="card-kicker">Atrasadas</div>
          <div className="card-title" style={{ fontSize: 28, color: 'var(--color-accent-700)' }}>{overdueCount}</div>
        </div>
      </div>

      <div className="hr" style={{ marginBottom: 'var(--space-2)' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', margin: 0 }}>Proyección mensual — {currency}</h2>
        <div style={{ display: 'flex', gap: 'var(--space-4)', fontSize: 13 }}>
          <span><span style={{ display: 'inline-block', width: 10, height: 10, background: 'var(--color-neutral-300)', marginRight: 6 }} />Optimista</span>
          <span><span style={{ display: 'inline-block', width: 10, height: 10, background: 'var(--color-accent)', marginRight: 6 }} />Realista (ponderado)</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 'var(--space-3)', height: 280, borderBottom: '2px solid var(--color-divider)', paddingBottom: 2 }}>
        {monthlyBars.map((m, i) => (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: 4 }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: '100%', width: '100%', justifyContent: 'center' }}>
              <div style={{ width: '36%', maxWidth: 32, height: `${m.optHeightPct}%`, background: 'var(--color-neutral-300)' }} title={m.optTitle} />
              <div style={{ width: '36%', maxWidth: 32, height: `${m.realHeightPct}%`, background: 'var(--color-accent)' }} title={m.realTitle} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--color-neutral-700)', textAlign: 'center' }}>{m.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

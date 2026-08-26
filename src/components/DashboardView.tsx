import { useMemo, useState } from 'react';
import { TrendingUp, Target, Briefcase, AlertTriangle } from 'lucide-react';
import type { Currency, GoalPeriod, Goals, Market, Operation, ProbScenario, RangeMonths } from '../lib/types';
import {
  addMonths, fmtMoney, isOverdue, monthLabel, netCommission, passesFilters, quarterMonths, sumWeightedInMonths,
  todayStr, weightedIncome, yearMonths, ymOf,
} from '../lib/calculations';

interface Props {
  operations: Operation[];
  marketFilter: 'all' | Market;
  probMin: ProbScenario;
  currency: Currency;
  rangeMonths: RangeMonths;
  goals: Goals;
  onSetGoal: (period: GoalPeriod, currency: Currency, value: number) => void;
}

const GOAL_PERIODS: { key: GoalPeriod; label: string }[] = [
  { key: 'mensual', label: 'Mes en curso' },
  { key: 'trimestral', label: 'Trimestre en curso' },
  { key: 'anual', label: 'Año en curso' },
];

function GoalRow({
  label, currentValue, goalValue, currency, onSetGoal,
}: {
  label: string; currentValue: number; goalValue: number; currency: Currency; onSetGoal: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(goalValue || ''));
  const [editing, setEditing] = useState(false);
  const pct = goalValue > 0 ? Math.min(100, (currentValue / goalValue) * 100) : 0;
  const barColor = pct >= 100 ? 'var(--color-success-600)' : 'var(--color-primary-600)';

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, color: 'var(--color-neutral-600)', minWidth: 140 }}>{label}</span>
        {editing ? (
          <input
            className="input"
            type="number"
            autoFocus
            style={{ width: 120 }}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => { setEditing(false); onSetGoal(Number(draft) || 0); }}
            onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
          />
        ) : (
          <button
            className="btn btn-secondary"
            style={{ padding: '5px 10px', fontSize: 12.5 }}
            onClick={() => { setDraft(String(goalValue || '')); setEditing(true); }}
          >
            {goalValue > 0 ? fmtMoney(goalValue, currency) : 'Poné una meta →'}
          </button>
        )}
        <span style={{ marginLeft: 'auto', fontSize: 13, fontWeight: 600 }}>
          {fmtMoney(currentValue, currency)}
          {goalValue > 0 && <> de {fmtMoney(goalValue, currency)} <span style={{ color: barColor }}>({pct.toFixed(0)}%)</span></>}
        </span>
      </div>
      {goalValue > 0 && (
        <div style={{ height: 8, background: 'var(--color-neutral-200)', marginTop: 6, borderRadius: 999, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${pct}%`, background: barColor, transition: 'width 0.3s', borderRadius: 999 }} />
        </div>
      )}
    </div>
  );
}

export default function DashboardView({ operations, marketFilter, probMin, currency, rangeMonths, goals, onSetGoal }: Props) {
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

  const currentMonthReal = monthlySums[0]?.real ?? 0;
  const currentQuarterReal = useMemo(
    () => sumWeightedInMonths(filtered, currency, quarterMonths(today)),
    [filtered, currency, today],
  );
  const currentYearReal = useMemo(
    () => sumWeightedInMonths(filtered, currency, yearMonths(today)),
    [filtered, currency, today],
  );
  const goalCurrentValues: Record<GoalPeriod, number> = {
    mensual: currentMonthReal,
    trimestral: currentQuarterReal,
    anual: currentYearReal,
  };

  return (
    <div>
      <div
        className="dash-cards"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-4)', marginBottom: 'var(--space-5)' }}
      >
        <div className="stat-card" style={{ '--stat-color': 'var(--color-info-600)', '--stat-color-bg': 'var(--color-info-100)' } as React.CSSProperties}>
          <div className="stat-icon"><TrendingUp size={17} /></div>
          <div className="card-kicker">Optimista ({currency})</div>
          <div className="card-title" style={{ fontSize: 26 }}>{fmtMoney(totalOptimista, currency)}</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--color-secondary-600)', '--stat-color-bg': 'var(--color-secondary-100)' } as React.CSSProperties}>
          <div className="stat-icon"><Target size={17} /></div>
          <div className="card-kicker">Realista, ponderado ({currency})</div>
          <div className="card-title" style={{ fontSize: 26, color: 'var(--color-secondary-700)' }}>{fmtMoney(totalRealista, currency)}</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--color-primary-600)', '--stat-color-bg': 'var(--color-primary-100)' } as React.CSSProperties}>
          <div className="stat-icon"><Briefcase size={17} /></div>
          <div className="card-kicker">Operaciones activas</div>
          <div className="card-title" style={{ fontSize: 26 }}>{activeOpsCount}</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--color-danger-600)', '--stat-color-bg': 'var(--color-danger-100)' } as React.CSSProperties}>
          <div className="stat-icon"><AlertTriangle size={17} /></div>
          <div className="card-kicker">Atrasadas</div>
          <div className="card-title" style={{ fontSize: 26, color: overdueCount > 0 ? 'var(--color-danger-700)' : 'var(--color-text)' }}>{overdueCount}</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-kicker" style={{ marginBottom: 'var(--space-3)' }}>Metas ({currency})</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {GOAL_PERIODS.map((p) => (
            <GoalRow
              key={p.key}
              label={p.label}
              currentValue={goalCurrentValues[p.key]}
              goalValue={goals[p.key][currency] || 0}
              currency={currency}
              onSetGoal={(value) => onSetGoal(p.key, currency, value)}
            />
          ))}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <h2 style={{ fontFamily: 'var(--font-heading)', margin: 0, color: 'var(--color-primary-700)' }}>Proyección mensual — {currency}</h2>
          <div style={{ display: 'flex', gap: 'var(--space-4)', fontSize: 13 }}>
            <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: 'var(--color-neutral-300)', marginRight: 6 }} />Optimista</span>
            <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: 'var(--color-secondary-600)', marginRight: 6 }} />Realista (ponderado)</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 'var(--space-3)', height: 260, borderBottom: '2px solid var(--color-divider)', paddingBottom: 2 }}>
          {monthlyBars.map((m, i) => (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: 4 }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: '100%', width: '100%', justifyContent: 'center' }}>
                <div style={{ width: '36%', maxWidth: 32, height: `${m.optHeightPct}%`, background: 'var(--color-neutral-300)', borderRadius: '6px 6px 0 0' }} title={m.optTitle} />
                <div style={{ width: '36%', maxWidth: 32, height: `${m.realHeightPct}%`, background: 'linear-gradient(180deg, var(--color-secondary-500), var(--color-primary-600))', borderRadius: '6px 6px 0 0' }} title={m.realTitle} />
              </div>
              <div style={{ fontSize: 11, color: 'var(--color-neutral-600)', textAlign: 'center' }}>{m.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

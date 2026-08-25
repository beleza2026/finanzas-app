import { useMemo, useState } from 'react';
import { TrendingUp, Target, Briefcase, AlertTriangle } from 'lucide-react';
import type { Currency, Goals, Market, Operation, ProbScenario, RangeMonths } from '../lib/types';
import {
  addMonths, fmtMoney, isOverdue, monthLabel, netCommission, passesFilters, todayStr, weightedIncome, ymOf,
} from '../lib/calculations';

interface Props {
  operations: Operation[];
  marketFilter: 'all' | Market;
  probMin: ProbScenario;
  currency: Currency;
  rangeMonths: RangeMonths;
  goals: Goals;
  onSetGoal: (currency: Currency, value: number) => void;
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
  const goalValue = goals[currency] || 0;
  const goalPct = goalValue > 0 ? Math.min(100, (currentMonthReal / goalValue) * 100) : 0;

  const [goalDraft, setGoalDraft] = useState(String(goalValue || ''));
  const [editingGoal, setEditingGoal] = useState(false);

  const goalBarColor = goalPct >= 100 ? 'var(--color-success-600)' : 'var(--color-primary-600)';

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

      <div
        className="stat-card"
        style={{
          marginBottom: 'var(--space-5)',
          '--stat-color-bg': goalPct >= 100 ? 'var(--color-success-100)' : 'var(--color-primary-100)',
        } as React.CSSProperties}
      >
        <div className="card-kicker">Meta del mes en curso ({currency})</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, color: 'var(--color-neutral-600)' }}>Objetivo:</span>
          {editingGoal ? (
            <input
              className="input"
              type="number"
              autoFocus
              style={{ width: 140 }}
              value={goalDraft}
              onChange={(e) => setGoalDraft(e.target.value)}
              onBlur={() => { setEditingGoal(false); onSetGoal(currency, Number(goalDraft) || 0); }}
              onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
            />
          ) : (
            <button
              className="btn btn-secondary"
              style={{ padding: '6px 12px' }}
              onClick={() => { setGoalDraft(String(goalValue || '')); setEditingGoal(true); }}
            >
              {goalValue > 0 ? fmtMoney(goalValue, currency) : 'Poné una meta →'}
            </button>
          )}
          <span style={{ marginLeft: 'auto', fontSize: 14, fontWeight: 600 }}>
            {fmtMoney(currentMonthReal, currency)}
            {goalValue > 0 && <> de {fmtMoney(goalValue, currency)} <span style={{ color: goalBarColor }}>({goalPct.toFixed(0)}%)</span></>}
          </span>
        </div>
        {goalValue > 0 && (
          <div style={{ height: 10, background: 'var(--color-neutral-200)', marginTop: 'var(--space-3)', borderRadius: 999, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${goalPct}%`, background: goalBarColor, transition: 'width 0.3s', borderRadius: 999 }} />
          </div>
        )}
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

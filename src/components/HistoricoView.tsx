import { useMemo } from 'react';
import type { Currency, Market, Operation, ProbScenario } from '../lib/types';
import { fmtMoney, monthLabel, netCommission, passesFilters, todayStr, weightedIncome, ymOf } from '../lib/calculations';

interface Props {
  operations: Operation[];
  marketFilter: 'all' | Market;
  probMin: ProbScenario;
  currency: Currency;
}

export default function HistoricoView({ operations, marketFilter, probMin, currency }: Props) {
  const today = todayStr();
  const curMonth = today.slice(0, 7);

  const historicoRows = useMemo(() => {
    const pastMonthsSet = new Set<string>();
    operations.forEach((o) => {
      const ym = ymOf(o.expectedDate);
      if (ym && ym < curMonth) pastMonthsSet.add(ym);
      if (o.status === 'cobrada' && o.actualDate) {
        const aym = ymOf(o.actualDate);
        if (aym && aym < curMonth) pastMonthsSet.add(aym);
      }
    });
    const pastMonths = Array.from(pastMonthsSet).sort().slice(-6);

    return pastMonths.map((ym) => {
      const projected = operations
        .filter((o) => passesFilters(o, marketFilter, probMin) && o.currency === currency && o.status !== 'caido' && ymOf(o.expectedDate) === ym)
        .reduce((a, o) => a + weightedIncome(o), 0);
      const actual = operations
        .filter((o) => o.status === 'cobrada' && o.currency === currency && ymOf(o.actualDate) === ym)
        .reduce((a, o) => a + (o.actualAmount != null ? Number(o.actualAmount) : netCommission(o)), 0);
      const deviation = actual - projected;
      const devPct = projected !== 0 ? (deviation / projected) * 100 : null;
      return {
        label: monthLabel(ym),
        projectedFmt: fmtMoney(projected, currency),
        actualFmt: fmtMoney(actual, currency),
        deviationLabel: devPct === null ? fmtMoney(deviation, currency) : (deviation >= 0 ? '+' : '') + devPct.toFixed(0) + '%',
        deviationStyle: deviation >= 0
          ? { color: 'var(--color-success-600)', fontWeight: 600 as const }
          : { color: 'var(--color-danger-600)', fontWeight: 600 as const },
      };
    });
  }, [operations, marketFilter, probMin, currency, curMonth]);

  return (
    <div>
      <p style={{ maxWidth: 640, color: 'var(--color-neutral-700)', marginTop: 0 }}>
        Compara lo proyectado (realista, ponderado) contra lo efectivamente cobrado, mes a mes, en {currency}. Marcá una
        operación como "Cobrada" con su monto y fecha real para que aparezca acá.
      </p>
      <table className="table" style={{ width: '100%', maxWidth: 760 }}>
        <thead>
          <tr>
            <th>Mes</th>
            <th>Proyectado (realista)</th>
            <th>Cobrado real</th>
            <th>Desvío</th>
          </tr>
        </thead>
        <tbody>
          {historicoRows.map((h, i) => (
            <tr key={i}>
              <td>{h.label}</td>
              <td>{h.projectedFmt}</td>
              <td>{h.actualFmt}</td>
              <td style={h.deviationStyle}>{h.deviationLabel}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {historicoRows.length === 0 && (
        <p style={{ color: 'var(--color-neutral-700)' }}>Todavía no hay meses pasados con datos suficientes.</p>
      )}
    </div>
  );
}

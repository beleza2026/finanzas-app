import type { Currency, CurrencyFilter, Market, ProbScenario, RangeMonths, View } from '../lib/types';

interface Props {
  view: View;
  marketFilter: 'all' | Market;
  onMarketFilterChange: (v: 'all' | Market) => void;
  probMin: ProbScenario;
  onProbMinChange: (v: ProbScenario) => void;
  currency: Currency;
  onCurrencyChange: (v: Currency) => void;
  rangeMonths: RangeMonths;
  onRangeMonthsChange: (v: RangeMonths) => void;
  tableCurrencyFilter: CurrencyFilter;
  onTableCurrencyFilterChange: (v: CurrencyFilter) => void;
  onNewOp: () => void;
}

export default function FilterBar({
  view, marketFilter, onMarketFilterChange, probMin, onProbMinChange,
  currency, onCurrencyChange, rangeMonths, onRangeMonthsChange,
  tableCurrencyFilter, onTableCurrencyFilterChange, onNewOp,
}: Props) {
  const showCurrencyToggle = view === 'dashboard' || view === 'historico';
  const showRangeToggle = view === 'dashboard';
  const showTableCurrencyFilter = view === 'table';
  const isTableView = view === 'table';

  return (
    <div
      style={{
        display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)', alignItems: 'flex-end',
        padding: 'var(--space-4) var(--space-5)', borderBottom: '2px solid var(--color-divider)',
        background: 'linear-gradient(90deg, var(--color-primary-100), var(--color-secondary-100))',
      }}
    >
      <div className="field" style={{ minWidth: 180 }}>
        <label>Mercado</label>
        <select
          className="input"
          value={marketFilter}
          onChange={(e) => onMarketFilterChange(e.target.value as 'all' | Market)}
        >
          <option value="all">Todos</option>
          <option value="AR">Argentina</option>
          <option value="Miami">Miami</option>
        </select>
      </div>

      <div className="field">
        <label>Escenario (probabilidad)</label>
        <div className="seg">
          <div className={`seg-opt ${probMin === 0 ? 'active' : ''}`} onClick={() => onProbMinChange(0)}>Todas</div>
          <div className={`seg-opt ${probMin === 60 ? 'active' : ''}`} onClick={() => onProbMinChange(60)}>60%+</div>
          <div className={`seg-opt ${probMin === 80 ? 'active' : ''}`} onClick={() => onProbMinChange(80)}>80%+</div>
        </div>
      </div>

      {showCurrencyToggle && (
        <div className="field">
          <label>Moneda</label>
          <div className="seg">
            <div className={`seg-opt ${currency === 'ARS' ? 'active' : ''}`} onClick={() => onCurrencyChange('ARS')}>ARS</div>
            <div className={`seg-opt ${currency === 'USD' ? 'active' : ''}`} onClick={() => onCurrencyChange('USD')}>USD</div>
          </div>
        </div>
      )}

      {showRangeToggle && (
        <div className="field">
          <label>Horizonte</label>
          <div className="seg">
            <div className={`seg-opt ${rangeMonths === 6 ? 'active' : ''}`} onClick={() => onRangeMonthsChange(6)}>6 meses</div>
            <div className={`seg-opt ${rangeMonths === 12 ? 'active' : ''}`} onClick={() => onRangeMonthsChange(12)}>12 meses</div>
          </div>
        </div>
      )}

      {showTableCurrencyFilter && (
        <div className="field" style={{ minWidth: 160 }}>
          <label>Moneda (tabla)</label>
          <select
            className="input"
            value={tableCurrencyFilter}
            onChange={(e) => onTableCurrencyFilterChange(e.target.value as CurrencyFilter)}
          >
            <option value="all">ARS + USD</option>
            <option value="ARS">Solo ARS</option>
            <option value="USD">Solo USD</option>
          </select>
        </div>
      )}

      {isTableView && (
        <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={onNewOp}>
          + Nueva operación
        </button>
      )}
    </div>
  );
}

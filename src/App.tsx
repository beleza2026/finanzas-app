import { useEffect, useMemo, useState } from 'react';
import type {
  Client, Currency, CurrencyFilter, FinanceLineItem, GoalPeriod, Goals, Market, MonthExtraItem, Operation,
  ProbScenario, RangeMonths, SortDir, SortField, View,
} from './lib/types';
import { useLocalStorageState } from './lib/useLocalStorageState';
import { sampleOperations } from './lib/sampleData';
import { useContextData } from './lib/useContextData';
import { useTheme } from './lib/useTheme';
import { derivedRentValue, isOverdue, isUpcoming, seedChecklist, todayStr } from './lib/calculations';
import { buildClientsFromRows, parseSpreadsheet, type ColumnMap } from './lib/clientImport';
import { exportToExcel } from './lib/exportExcel';
import {
  ensureFixedCategories, FIXED_EXPENSE_CATEGORIES, FIXED_INCOME_CATEGORIES,
  seedExpenseLines, seedIncomeLines, setLineAmount, setLineBudget,
} from './lib/financeData';

import Nav from './components/Nav';
import FilterBar from './components/FilterBar';
import SearchBar from './components/SearchBar';
import OverdueBanner from './components/OverdueBanner';
import UpcomingBanner from './components/UpcomingBanner';
import DashboardView from './components/DashboardView';
import TableView from './components/TableView';
import HistoricoView from './components/HistoricoView';
import ContextoView from './components/ContextoView';
import ClientesView from './components/ClientesView';
import FinanzasView from './components/FinanzasView';
import RadarView from './components/RadarView';
import CalendarioView from './components/CalendarioView';
import OperationModal from './components/OperationModal';
import BackupModal from './components/BackupModal';
import CalculadoraModal from './components/CalculadoraModal';

const OPS_KEY = 'pipeline_inmobiliario_ops_v1';
const CLIENTS_KEY = 'pipeline_inmobiliario_clientes_v1';
const GOALS_KEY = 'pipeline_inmobiliario_metas_v2';
const EXPENSE_LINES_KEY = 'pipeline_inmobiliario_gastos_v3';
const INCOME_LINES_KEY = 'pipeline_inmobiliario_ingresos_v3';
const EXTRA_EXPENSES_KEY = 'pipeline_inmobiliario_gastos_extra_v1';
const EXTRA_INCOME_KEY = 'pipeline_inmobiliario_ingresos_extra_v1';

const EMPTY_GOALS: Goals = {
  mensual: { ARS: 0, USD: 0 },
  trimestral: { ARS: 0, USD: 0 },
  anual: { ARS: 0, USD: 0 },
};

interface ImportState {
  mapping: boolean;
  fileName: string;
  headers: string[];
  dataRows: unknown[][];
  colMap: ColumnMap;
}

const EMPTY_IMPORT: ImportState = { mapping: false, fileName: '', headers: [], dataRows: [], colMap: {} };

function blankOperation(): Operation {
  return {
    id: 'op' + Date.now(),
    name: '',
    ownerName: '',
    type: 'venta',
    market: 'AR',
    value: 0,
    currency: 'ARS',
    commissionPct: 3,
    agencyPct: 0,
    probabilityPct: 50,
    expectedDate: todayStr(),
    status: 'en_curso',
    note: '',
    actualAmount: null,
    actualDate: null,
    checklist: seedChecklist(),
  };
}

export default function App() {
  const [operations, setOperations] = useLocalStorageState<Operation[]>(OPS_KEY, sampleOperations);
  const [clients, setClients] = useLocalStorageState<Client[]>(CLIENTS_KEY, () => []);
  const [goals, setGoals] = useLocalStorageState<Goals>(GOALS_KEY, () => EMPTY_GOALS);
  const [expenseLines, setExpenseLines] = useLocalStorageState<FinanceLineItem[]>(EXPENSE_LINES_KEY, seedExpenseLines);
  const [incomeLines, setIncomeLines] = useLocalStorageState<FinanceLineItem[]>(INCOME_LINES_KEY, seedIncomeLines);
  // Ítems sueltos que solo existen en el mes en que se cargaron (no se repiten en los demás meses).
  const [extraExpensesByMonth, setExtraExpensesByMonth] =
    useLocalStorageState<Record<string, MonthExtraItem[]>>(EXTRA_EXPENSES_KEY, () => ({}));
  const [extraIncomeByMonth, setExtraIncomeByMonth] =
    useLocalStorageState<Record<string, MonthExtraItem[]>>(EXTRA_INCOME_KEY, () => ({}));

  // Si en el futuro se suma una categoría fija nueva, aparece sola sin pisar lo ya cargado.
  useEffect(() => {
    setExpenseLines((prev) => ensureFixedCategories(prev, FIXED_EXPENSE_CATEGORIES, 'fx'));
    setIncomeLines((prev) => ensureFixedCategories(prev, FIXED_INCOME_CATEGORIES, 'fi'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [view, setView] = useState<View>('dashboard');
  const [marketFilter, setMarketFilter] = useState<'all' | Market>('all');
  const [probMin, setProbMin] = useState<ProbScenario>(0);
  const [currency, setCurrency] = useState<Currency>('ARS');
  const [tableCurrencyFilter, setTableCurrencyFilter] = useState<CurrencyFilter>('all');
  const [rangeMonths, setRangeMonths] = useState<RangeMonths>(6);
  const [sort, setSort] = useState<{ field: SortField; dir: SortDir }>({ field: 'expectedDate', dir: 'asc' });

  const [modal, setModal] = useState<{ open: boolean; isNew: boolean; form: Operation | null }>({
    open: false, isNew: false, form: null,
  });

  const [importState, setImportState] = useState<ImportState>(EMPTY_IMPORT);
  const [backupOpen, setBackupOpen] = useState(false);
  const [calculadoraOpen, setCalculadoraOpen] = useState(false);

  const { isDark, toggle: toggleTheme } = useTheme();
  const contextData = useContextData();

  const today = todayStr();
  const overdueCount = useMemo(() => operations.filter((o) => isOverdue(o, today)).length, [operations, today]);
  const upcomingCount = useMemo(
    () => operations.filter((o) => isUpcoming(o, today)).length,
    [operations, today],
  );

  function handleExport() {
    exportToExcel(operations, clients);
  }

  function setGoal(period: GoalPeriod, cur: Currency, value: number) {
    setGoals((prev) => ({ ...prev, [period]: { ...prev[period], [cur]: value } }));
  }

  // ---- Operations CRUD ----
  function openNewOp() {
    setModal({ open: true, isNew: true, form: blankOperation() });
  }
  function openDetail(op: Operation) {
    setModal({ open: true, isNew: false, form: { ...op } });
  }
  function closeModal() {
    setModal({ open: false, isNew: false, form: null });
  }
  function setFormField(patch: Partial<Operation>) {
    setModal((m) => {
      if (!m.form) return m;
      const form: Operation = { ...m.form, ...patch };
      if (
        form.type === 'alquiler' &&
        (patch.monthlyRent !== undefined || patch.totalMonths !== undefined || patch.type !== undefined)
      ) {
        form.value = derivedRentValue(form.monthlyRent, form.totalMonths);
      }
      return { ...m, form };
    });
  }
  function saveModal() {
    const form = modal.form;
    if (!form) return;
    if (!form.name.trim()) {
      window.alert('Poné un nombre / referencia para la propiedad.');
      return;
    }
    setOperations((prev) => {
      const exists = prev.some((o) => o.id === form.id);
      return exists ? prev.map((o) => (o.id === form.id ? form : o)) : [...prev, form];
    });
    closeModal();
  }
  function updateOp(id: string, patch: Partial<Operation>) {
    setOperations((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  }
  function deleteOp(id: string) {
    if (!window.confirm('¿Borrar esta operación?')) return;
    setOperations((prev) => prev.filter((o) => o.id !== id));
  }

  // ---- Sorting ----
  function sortByProb() {
    setSort((s) => ({ field: 'probabilityPct', dir: s.field === 'probabilityPct' && s.dir === 'asc' ? 'desc' : 'asc' }));
  }
  function sortByDate() {
    setSort((s) => ({ field: 'expectedDate', dir: s.field === 'expectedDate' && s.dir === 'asc' ? 'desc' : 'asc' }));
  }

  // ---- Clients ----
  function openNewClient() {
    setClients((prev) => [...prev, { id: 'cl' + Date.now(), name: '', phone: '', email: '', interest: '', note: '' }]);
  }
  function updateClient(id: string, patch: Partial<Client>) {
    setClients((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }
  function deleteClient(id: string) {
    if (!window.confirm('¿Borrar este cliente?')) return;
    setClients((prev) => prev.filter((c) => c.id !== id));
  }

  // ---- Finanzas personales — categorías fijas (recurrentes, mes a mes) ----
  function setExpenseAmount(id: string, ym: string, value: number) {
    setExpenseLines((prev) => setLineAmount(prev, id, ym, value));
  }
  function setExpenseBudget(id: string, ym: string, value: number) {
    setExpenseLines((prev) => setLineBudget(prev, id, ym, value));
  }
  function updateExpenseLine(id: string, patch: Partial<Pick<FinanceLineItem, 'currency'>>) {
    setExpenseLines((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }
  function setIncomeAmount(id: string, ym: string, value: number) {
    setIncomeLines((prev) => setLineAmount(prev, id, ym, value));
  }
  function updateIncomeLine(id: string, patch: Partial<Pick<FinanceLineItem, 'currency'>>) {
    setIncomeLines((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  // ---- Finanzas personales — ítems sueltos, exclusivos del mes donde se cargan ----
  function addExtraExpense(ym: string) {
    setExtraExpensesByMonth((prev) => ({
      ...prev,
      [ym]: [...(prev[ym] ?? []), { id: 'exx' + Date.now(), label: '', currency: 'ARS', amount: 0 }],
    }));
  }
  function updateExtraExpense(ym: string, id: string, patch: Partial<Omit<MonthExtraItem, 'id'>>) {
    setExtraExpensesByMonth((prev) => ({
      ...prev,
      [ym]: (prev[ym] ?? []).map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  }
  function deleteExtraExpense(ym: string, id: string) {
    if (!window.confirm('¿Borrar este gasto?')) return;
    setExtraExpensesByMonth((prev) => ({ ...prev, [ym]: (prev[ym] ?? []).filter((it) => it.id !== id) }));
  }
  function addExtraIncome(ym: string) {
    setExtraIncomeByMonth((prev) => ({
      ...prev,
      [ym]: [...(prev[ym] ?? []), { id: 'inx' + Date.now(), label: '', currency: 'ARS', amount: 0 }],
    }));
  }
  function updateExtraIncome(ym: string, id: string, patch: Partial<Omit<MonthExtraItem, 'id'>>) {
    setExtraIncomeByMonth((prev) => ({
      ...prev,
      [ym]: (prev[ym] ?? []).map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  }
  function deleteExtraIncome(ym: string, id: string) {
    if (!window.confirm('¿Borrar este ingreso?')) return;
    setExtraIncomeByMonth((prev) => ({ ...prev, [ym]: (prev[ym] ?? []).filter((it) => it.id !== id) }));
  }

  // ---- Spreadsheet import ----
  function onFileSelected(file: File) {
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const result = evt.target?.result as string;
        const { headers, dataRows, colMap } = await parseSpreadsheet(result);
        setImportState({ mapping: true, fileName: file.name, headers, dataRows, colMap });
      } catch {
        window.alert('No se pudo leer el archivo. Probá exportarlo como .xlsx o .csv.');
      }
    };
    reader.readAsBinaryString(file);
  }
  function onColMapChange(key: keyof ColumnMap, idx: number) {
    setImportState((s) => ({ ...s, colMap: { ...s.colMap, [key]: idx } }));
  }
  function cancelImport() {
    setImportState(EMPTY_IMPORT);
  }
  function confirmImport() {
    const newClients = buildClientsFromRows(importState.dataRows, importState.colMap);
    setClients((prev) => [...prev, ...newClients]);
    setImportState(EMPTY_IMPORT);
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Nav
        view={view}
        onChangeView={setView}
        onExport={handleExport}
        onOpenBackup={() => setBackupOpen(true)}
        onOpenCalculadora={() => setCalculadoraOpen(true)}
        isDarkMode={isDark}
        onToggleTheme={toggleTheme}
      />

      <div style={{ display: 'flex', padding: 'var(--space-3) var(--space-5)', borderBottom: '2px solid var(--color-divider)', background: 'var(--color-primary-100)' }}>
        <SearchBar
          operations={operations}
          clients={clients}
          onOpenOperation={openDetail}
          onGoToClientes={() => setView('clientes')}
          onChangeView={setView}
        />
      </div>

      <FilterBar
        view={view}
        marketFilter={marketFilter}
        onMarketFilterChange={setMarketFilter}
        probMin={probMin}
        onProbMinChange={setProbMin}
        currency={currency}
        onCurrencyChange={setCurrency}
        rangeMonths={rangeMonths}
        onRangeMonthsChange={setRangeMonths}
        tableCurrencyFilter={tableCurrencyFilter}
        onTableCurrencyFilterChange={setTableCurrencyFilter}
        onNewOp={openNewOp}
      />

      <OverdueBanner overdueCount={overdueCount} />
      <UpcomingBanner upcomingCount={upcomingCount} />

      <div style={{ flex: 1, padding: 'var(--space-5)' }}>
        {view === 'dashboard' && (
          <DashboardView
            operations={operations}
            marketFilter={marketFilter}
            probMin={probMin}
            currency={currency}
            rangeMonths={rangeMonths}
            goals={goals}
            onSetGoal={setGoal}
          />
        )}
        {view === 'table' && (
          <TableView
            operations={operations}
            marketFilter={marketFilter}
            probMin={probMin}
            tableCurrencyFilter={tableCurrencyFilter}
            sortField={sort.field}
            sortDir={sort.dir}
            onSortByProb={sortByProb}
            onSortByDate={sortByDate}
            onOpenDetail={openDetail}
            onDeleteOp={deleteOp}
            onUpdateOp={updateOp}
          />
        )}
        {view === 'historico' && (
          <HistoricoView operations={operations} marketFilter={marketFilter} probMin={probMin} currency={currency} />
        )}
        {view === 'contexto' && <ContextoView data={contextData} />}
        {view === 'clientes' && (
          <ClientesView
            clients={clients}
            onOpenNewClient={openNewClient}
            onUpdateClient={updateClient}
            onDeleteClient={deleteClient}
            onFileSelected={onFileSelected}
            importState={importState}
            onColMapChange={onColMapChange}
            onCancelImport={cancelImport}
            onConfirmImport={confirmImport}
          />
        )}
        {view === 'finanzas' && (
          <FinanzasView
            operations={operations}
            expenseLines={expenseLines}
            incomeLines={incomeLines}
            extraExpensesByMonth={extraExpensesByMonth}
            extraIncomeByMonth={extraIncomeByMonth}
            onSetExpenseAmount={setExpenseAmount}
            onSetExpenseBudget={setExpenseBudget}
            onUpdateExpenseLine={updateExpenseLine}
            onSetIncomeAmount={setIncomeAmount}
            onUpdateIncomeLine={updateIncomeLine}
            onAddExtraExpense={addExtraExpense}
            onUpdateExtraExpense={updateExtraExpense}
            onDeleteExtraExpense={deleteExtraExpense}
            onAddExtraIncome={addExtraIncome}
            onUpdateExtraIncome={updateExtraIncome}
            onDeleteExtraIncome={deleteExtraIncome}
          />
        )}
        {view === 'buscador' && <RadarView />}
        {view === 'calendario' && <CalendarioView />}
      </div>

      {modal.open && modal.form && (
        <OperationModal
          isNew={modal.isNew}
          form={modal.form}
          onChange={setFormField}
          onSave={saveModal}
          onCancel={closeModal}
        />
      )}
      {backupOpen && <BackupModal onClose={() => setBackupOpen(false)} />}
      {calculadoraOpen && <CalculadoraModal onClose={() => setCalculadoraOpen(false)} />}
    </div>
  );
}

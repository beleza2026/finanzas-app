import { useMemo, useState } from 'react';
import type {
  Client, Currency, CurrencyFilter, Market, Operation, ProbScenario, RangeMonths, SortDir, SortField, View,
} from './lib/types';
import { useLocalStorageState } from './lib/useLocalStorageState';
import { sampleOperations } from './lib/sampleData';
import { useContextData } from './lib/useContextData';
import { derivedRentValue, isOverdue, todayStr } from './lib/calculations';
import { buildClientsFromRows, parseSpreadsheet, type ColumnMap } from './lib/clientImport';

import Nav from './components/Nav';
import FilterBar from './components/FilterBar';
import OverdueBanner from './components/OverdueBanner';
import DashboardView from './components/DashboardView';
import TableView from './components/TableView';
import HistoricoView from './components/HistoricoView';
import ContextoView from './components/ContextoView';
import ClientesView from './components/ClientesView';
import OperationModal from './components/OperationModal';

const OPS_KEY = 'pipeline_inmobiliario_ops_v1';
const CLIENTS_KEY = 'pipeline_inmobiliario_clientes_v1';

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
  };
}

export default function App() {
  const [operations, setOperations] = useLocalStorageState<Operation[]>(OPS_KEY, sampleOperations);
  const [clients, setClients] = useLocalStorageState<Client[]>(CLIENTS_KEY, () => []);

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

  const contextData = useContextData();

  const today = todayStr();
  const overdueCount = useMemo(() => operations.filter((o) => isOverdue(o, today)).length, [operations, today]);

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
      <Nav view={view} onChangeView={setView} />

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

      <div style={{ flex: 1, padding: 'var(--space-5)' }}>
        {view === 'dashboard' && (
          <DashboardView
            operations={operations}
            marketFilter={marketFilter}
            probMin={probMin}
            currency={currency}
            rangeMonths={rangeMonths}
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
    </div>
  );
}

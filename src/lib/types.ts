// Data model — see README / handoff spec for the exact business rules.

export type OperationType = 'venta' | 'alquiler' | 'alquiler_temporario';
export type Market = 'AR' | 'Miami';
export type Currency = 'ARS' | 'USD';
export type OperationStatus =
  | 'en_curso'
  | 'negociacion'
  | 'reservado'
  | 'cobrada'
  | 'caido';

/** One step of the closing checklist on an operation — free label, done/not done. */
export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface Operation {
  id: string;
  name: string;
  ownerName: string;
  type: OperationType;
  market: Market;
  /** For `alquiler`, this is DERIVED (monthlyRent * totalMonths) — not directly editable. */
  value: number;
  /** Only used when type === 'alquiler'. */
  monthlyRent?: number;
  /** Only used when type === 'alquiler'. */
  totalMonths?: number;
  currency: Currency;
  /** % commission on `value`. */
  commissionPct: number;
  /** % that the martillero/agency takes OUT of the gross commission. */
  agencyPct: number;
  /** Editable estimate of closing probability, 0-100. */
  probabilityPct: number;
  /** Expected collection date, YYYY-MM-DD. */
  expectedDate: string;
  status: OperationStatus;
  note: string;
  /** Filled when status === 'cobrada'. */
  actualAmount: number | null;
  /** Filled when status === 'cobrada'. */
  actualDate: string | null;
  /** Optional — missing on older/sample operations; read through `getChecklist()`. */
  checklist?: ChecklistItem[];
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  interest: string;
  note: string;
}

export type View = 'dashboard' | 'table' | 'historico' | 'contexto' | 'clientes' | 'finanzas' | 'buscador' | 'calendario';

export type ProbScenario = 0 | 60 | 80;
export type RangeMonths = 6 | 12;
export type SortField = 'probabilityPct' | 'expectedDate';
export type SortDir = 'asc' | 'desc';
export type CurrencyFilter = 'all' | Currency;

/** Income goals per currency, tracked separately for each period. */
export type GoalPeriod = 'mensual' | 'trimestral' | 'anual';
export type Goals = Record<GoalPeriod, Record<Currency, number>>;

/** A new/edited operation while it's being drafted in the modal. */
export type OperationDraft = Operation;

// ---- Finanzas personales (personal-use addition) ----------------------------

/**
 * A standing (recurring) expense or income category — always present every
 * month, label locked, not deletable. Amount (and, for expenses, budget) is
 * tracked per month ('YYYY-MM' -> value), so the same category can carry a
 * different actual/budget in each month.
 */
export interface FinanceLineItem {
  id: string;
  label: string;
  currency: Currency;
  amountsByMonth: Record<string, number>;
  /** Planned amount per month — expense categories only; unused (stays empty) on income lines. */
  budgetsByMonth: Record<string, number>;
}

/**
 * A one-off expense/income row that belongs to a single month only — added
 * from that month's tab, never shown on other months, freely renamed/deleted.
 */
export interface MonthExtraItem {
  id: string;
  label: string;
  currency: Currency;
  amount: number;
}

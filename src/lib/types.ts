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
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  interest: string;
  note: string;
}

export type View = 'dashboard' | 'table' | 'historico' | 'contexto' | 'clientes' | 'finanzas' | 'buscador';

export type ProbScenario = 0 | 60 | 80;
export type RangeMonths = 6 | 12;
export type SortField = 'probabilityPct' | 'expectedDate';
export type SortDir = 'asc' | 'desc';
export type CurrencyFilter = 'all' | Currency;

/** Monthly income goal per currency — personal-use addition, not part of the original spec. */
export type Goals = Record<Currency, number>;

/** A new/edited operation while it's being drafted in the modal. */
export type OperationDraft = Operation;

// ---- Finanzas personales (personal-use addition) ----------------------------

/**
 * One row of the monthly finance grid (an expense category or a manual income
 * line) with its amount tracked per month ('YYYY-MM' -> amount). `fixed` rows
 * are the standing categories seeded on first use — always present, not
 * deletable, label locked; non-fixed rows are freely added/renamed/deleted.
 */
export interface FinanceLineItem {
  id: string;
  label: string;
  currency: Currency;
  fixed: boolean;
  amountsByMonth: Record<string, number>;
}

import type { Currency, Market, Operation, OperationStatus, OperationType } from './types';

export const MONTHS_ES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

export const TYPE_LABELS: Record<OperationType, string> = {
  venta: 'Venta',
  alquiler: 'Alquiler',
  alquiler_temporario: 'Alquiler temp.',
};

export const MARKET_LABELS: Record<Market, string> = {
  AR: 'Argentina',
  Miami: 'Miami',
};

export const STATUS_LABELS: Record<OperationStatus, string> = {
  en_curso: 'En curso',
  negociacion: 'Negociación',
  reservado: 'Reservado',
  cobrada: 'Cobrada',
  caido: 'Caído',
};

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ymOf(dateStr: string | null | undefined): string | null {
  return dateStr ? dateStr.slice(0, 7) : null;
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  return `${MONTHS_ES[parseInt(m, 10) - 1]} ${y}`;
}

export function addMonths(ym: string, n: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function fmtMoney(amount: number | null | undefined, currency: Currency): string {
  try {
    return new Intl.NumberFormat(currency === 'ARS' ? 'es-AR' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  } catch {
    return (currency === 'ARS' ? 'ARS ' : 'US$ ') + Math.round(amount || 0).toLocaleString();
  }
}

/** For `alquiler`, value is derived from monthlyRent × totalMonths. */
export function derivedRentValue(monthlyRent: number | undefined, totalMonths: number | undefined): number {
  return (Number(monthlyRent) || 0) * (Number(totalMonths) || 0);
}

export function grossCommission(op: Pick<Operation, 'value' | 'commissionPct'>): number {
  return (Number(op.value) || 0) * (Number(op.commissionPct) || 0) / 100;
}

/** "Your" take-home after the agency/broker cut. */
export function netCommission(op: Pick<Operation, 'value' | 'commissionPct' | 'agencyPct'>): number {
  return grossCommission(op) * (1 - (Number(op.agencyPct) || 0) / 100);
}

/** Weighted (realistic) income. */
export function weightedIncome(
  op: Pick<Operation, 'value' | 'commissionPct' | 'agencyPct' | 'status' | 'probabilityPct'>,
): number {
  if (op.status === 'caido') return 0;
  const effectivePct = op.status === 'cobrada' ? 100 : Number(op.probabilityPct) || 0;
  return (netCommission(op) * effectivePct) / 100;
}

export function isOverdue(op: Pick<Operation, 'status' | 'expectedDate'>, today: string = todayStr()): boolean {
  return op.status === 'en_curso' && !!op.expectedDate && op.expectedDate < today;
}

export function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Not overdue yet, but due within the next `days` (default 7) — a heads-up before it becomes overdue. */
export function isUpcoming(
  op: Pick<Operation, 'status' | 'expectedDate'>,
  today: string = todayStr(),
  days = 7,
): boolean {
  if (!['en_curso', 'negociacion', 'reservado'].includes(op.status)) return false;
  if (!op.expectedDate || op.expectedDate < today) return false;
  return op.expectedDate <= addDays(today, days);
}

/** Market + probability-scenario filter shared across dashboard/table/histórico. */
export function passesFilters(
  op: Pick<Operation, 'market' | 'status' | 'probabilityPct'>,
  marketFilter: 'all' | Market,
  probMin: number,
): boolean {
  if (marketFilter !== 'all' && op.market !== marketFilter) return false;
  if (op.status !== 'caido' && op.status !== 'cobrada' && (Number(op.probabilityPct) || 0) < probMin) {
    return false;
  }
  return true;
}

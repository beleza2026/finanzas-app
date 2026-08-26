import type { Currency, FinanceLineItem, Operation } from './types';
import { addMonths, todayStr } from './calculations';

/** Gastos fijos del hogar — siempre presentes, no se borran (se pueden sumar otros). */
export const FIXED_EXPENSE_CATEGORIES = [
  'Combustible / Gs auto', 'Seguro', 'Internet', 'Personal Celu', 'Obra Social',
  'Hockey', 'Colegio', 'Jardinero', 'Agua', 'Marketing', 'Gimnasio', 'Romina', 'Gastos Casa',
];

export function seedExpenseLines(): FinanceLineItem[] {
  return FIXED_EXPENSE_CATEGORIES.map((label, i) => ({
    id: 'fx-' + i,
    label,
    currency: 'ARS' as Currency,
    fixed: true,
    amountsByMonth: {},
  }));
}

/** Últimos `n` meses (formato 'YYYY-MM'), ascendente, terminando en `endYm` (default: mes actual). */
export function lastMonths(n: number, endYm: string = todayStr().slice(0, 7)): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(addMonths(endYm, -i));
  return out;
}

/** Rango de meses fijo para la solapa Finanzas — Agosto 2026 a Agosto 2027, a pedido. */
export const FINANCE_RANGE_START = '2026-08';
export const FINANCE_RANGE_END = '2027-08';

/** Todos los meses ('YYYY-MM') entre `startYm` y `endYm`, ambos incluidos, ascendente. */
export function monthsInRange(startYm: string, endYm: string): string[] {
  const out: string[] = [];
  let cur = startYm;
  while (cur <= endYm) {
    out.push(cur);
    cur = addMonths(cur, 1);
  }
  return out;
}

export function lineAmount(item: FinanceLineItem, ym: string): number {
  return item.amountsByMonth[ym] || 0;
}

export function setLineAmount(items: FinanceLineItem[], id: string, ym: string, value: number): FinanceLineItem[] {
  return items.map((it) => (it.id === id ? { ...it, amountsByMonth: { ...it.amountsByMonth, [ym]: value } } : it));
}

const ZERO_BY_CURRENCY = (): Record<Currency, number> => ({ ARS: 0, USD: 0 });

/** Suma de una lista de líneas por mes, separado por moneda (nunca se convierte ARS<->USD). */
export function totalsByMonth(items: FinanceLineItem[], months: string[]): Record<string, Record<Currency, number>> {
  const out: Record<string, Record<Currency, number>> = {};
  months.forEach((ym) => {
    out[ym] = ZERO_BY_CURRENCY();
    items.forEach((it) => { out[ym][it.currency] += lineAmount(it, ym); });
  });
  return out;
}

/** Comisiones realmente cobradas, agrupadas por mes y moneda — derivado en vivo de Operaciones (status 'cobrada'). */
export function commissionsByMonth(operations: Operation[], months: string[]): Record<string, Record<Currency, number>> {
  const out: Record<string, Record<Currency, number>> = {};
  months.forEach((ym) => { out[ym] = ZERO_BY_CURRENCY(); });
  operations.forEach((op) => {
    if (op.status !== 'cobrada' || !op.actualDate || op.actualAmount == null) return;
    const ym = op.actualDate.slice(0, 7);
    if (out[ym]) out[ym][op.currency] += Number(op.actualAmount) || 0;
  });
  return out;
}

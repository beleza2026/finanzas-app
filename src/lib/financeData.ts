import type { Currency, FinanceLineItem, MonthExtraItem, Operation } from './types';
import { addMonths, todayStr } from './calculations';

/** Gastos fijos del hogar — siempre presentes, no se borran (se pueden sumar otros por mes). */
export const FIXED_EXPENSE_CATEGORIES = [
  'Combustible / Gs auto', 'Seguro', 'Internet', 'Personal Celu', 'Obra Social',
  'Hockey', 'Colegio', 'Jardinero', 'Agua', 'Marketing', 'Gimnasio', 'Romina', 'Gastos Casa',
];

/** Ingresos fijos — siempre presentes, además de las comisiones cobradas (automáticas) y los extras por mes. */
export const FIXED_INCOME_CATEGORIES = ['Billetera Virtual', 'Ayuda Colegio'];

function blankLine(idPrefix: string, i: number, label: string): FinanceLineItem {
  return { id: idPrefix + '-' + i, label, currency: 'ARS', amountsByMonth: {}, budgetsByMonth: {} };
}

export function seedExpenseLines(): FinanceLineItem[] {
  return FIXED_EXPENSE_CATEGORIES.map((label, i) => blankLine('fx', i, label));
}

export function seedIncomeLines(): FinanceLineItem[] {
  return FIXED_INCOME_CATEGORIES.map((label, i) => blankLine('fi', i, label));
}

/**
 * Adds any standing category that isn't present yet (by label), leaving existing rows
 * untouched — safe to run on every load so a newly-added fixed category (e.g. a future
 * "Billetera Virtual") shows up for people who already had data saved under the old set.
 */
export function ensureFixedCategories(items: FinanceLineItem[], categories: string[], idPrefix: string): FinanceLineItem[] {
  const have = new Set(items.map((it) => it.label));
  const missing = categories.filter((c) => !have.has(c));
  if (!missing.length) return items;
  return [...items, ...missing.map((label, i) => blankLine(idPrefix, items.length + i, label))];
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

/** Últimos `n` meses (formato 'YYYY-MM'), ascendente, terminando en `endYm` (default: mes actual). */
export function lastMonths(n: number, endYm: string = todayStr().slice(0, 7)): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(addMonths(endYm, -i));
  return out;
}

export function lineAmount(item: FinanceLineItem, ym: string): number {
  return item.amountsByMonth[ym] || 0;
}
export function setLineAmount(items: FinanceLineItem[], id: string, ym: string, value: number): FinanceLineItem[] {
  return items.map((it) => (it.id === id ? { ...it, amountsByMonth: { ...it.amountsByMonth, [ym]: value } } : it));
}

export function lineBudget(item: FinanceLineItem, ym: string): number {
  return (item.budgetsByMonth ?? {})[ym] || 0;
}
export function setLineBudget(items: FinanceLineItem[], id: string, ym: string, value: number): FinanceLineItem[] {
  return items.map((it) => (it.id === id ? { ...it, budgetsByMonth: { ...(it.budgetsByMonth ?? {}), [ym]: value } } : it));
}

const ZERO_BY_CURRENCY = (): Record<Currency, number> => ({ ARS: 0, USD: 0 });

/** Suma de una lista de líneas fijas por mes, separado por moneda (nunca se convierte ARS<->USD). */
export function totalsByMonth(items: FinanceLineItem[], months: string[]): Record<string, Record<Currency, number>> {
  const out: Record<string, Record<Currency, number>> = {};
  months.forEach((ym) => {
    out[ym] = ZERO_BY_CURRENCY();
    items.forEach((it) => { out[ym][it.currency] += lineAmount(it, ym); });
  });
  return out;
}

/** Suma de los ítems sueltos de un mes, separado por moneda. */
export function sumExtras(items: MonthExtraItem[]): Record<Currency, number> {
  const out = ZERO_BY_CURRENCY();
  items.forEach((it) => { out[it.currency] += Number(it.amount) || 0; });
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

function addByCurrency(a: Record<Currency, number>, b: Record<Currency, number>): Record<Currency, number> {
  return { ARS: a.ARS + b.ARS, USD: a.USD + b.USD };
}

/**
 * Total de ingresos y gastos de un mes (fijos + comisiones cobradas + extras sueltos de ese mes),
 * separado por moneda.
 */
export function monthFlow(
  ym: string,
  expenseLines: FinanceLineItem[],
  incomeLines: FinanceLineItem[],
  operations: Operation[],
  extraExpenses: MonthExtraItem[],
  extraIncome: MonthExtraItem[],
): { ingresos: Record<Currency, number>; gastos: Record<Currency, number> } {
  const gastos = addByCurrency(totalsByMonth(expenseLines, [ym])[ym], sumExtras(extraExpenses));
  const ingresos = addByCurrency(
    addByCurrency(totalsByMonth(incomeLines, [ym])[ym], commissionsByMonth(operations, [ym])[ym]),
    sumExtras(extraIncome),
  );
  return { ingresos, gastos };
}

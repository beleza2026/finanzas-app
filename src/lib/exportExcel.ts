import type { Client, Operation } from './types';
import { MARKET_LABELS, STATUS_LABELS, TYPE_LABELS, grossCommission, netCommission, weightedIncome } from './calculations';

/** Exports operations + clients to a two-sheet .xlsx, computed columns included. Lazy-loads xlsx on demand. */
export async function exportToExcel(operations: Operation[], clients: Client[]) {
  const XLSX = await import('xlsx');

  const opsRows = operations.map((o) => ({
    Propiedad: o.name,
    Propietario: o.ownerName,
    Tipo: TYPE_LABELS[o.type],
    Mercado: MARKET_LABELS[o.market],
    Valor: o.value,
    Moneda: o.currency,
    '% Comisión': o.commissionPct,
    'Comisión bruta': grossCommission(o),
    '% Martillero': o.agencyPct,
    'Comisión neta': netCommission(o),
    '% Probabilidad': o.probabilityPct,
    'Fecha estimada': o.expectedDate,
    Estado: STATUS_LABELS[o.status],
    'Ingreso ponderado': weightedIncome(o),
    'Monto real cobrado': o.actualAmount ?? '',
    'Fecha real de cobro': o.actualDate ?? '',
    Nota: o.note,
  }));

  const clientRows = clients.map((c) => ({
    Nombre: c.name,
    Teléfono: c.phone,
    Email: c.email,
    'Propiedad / interés': c.interest,
    Nota: c.note,
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(opsRows), 'Operaciones');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(clientRows), 'Clientes');

  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `pipeline-inmobiliario-${today}.xlsx`);
}

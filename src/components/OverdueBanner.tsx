import { AlertTriangle } from 'lucide-react';

interface Props {
  overdueCount: number;
}

export default function OverdueBanner({ overdueCount }: Props) {
  if (overdueCount <= 0) return null;
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
        padding: 'var(--space-3) var(--space-5)', background: 'var(--color-danger-100)',
        borderBottom: '2px solid var(--color-danger-600)',
      }}
    >
      <AlertTriangle size={18} color="var(--color-danger-700)" strokeWidth={2} />
      <span style={{ color: 'var(--color-danger-700)', fontWeight: 600 }}>
        {overdueCount} operación(es) "en curso" pasaron su fecha estimada — riesgo de atraso.
      </span>
    </div>
  );
}

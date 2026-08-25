import { Clock } from 'lucide-react';

interface Props {
  upcomingCount: number;
}

/** Heads-up for operations due within the next 7 days — informational, not the "already late" alarm. */
export default function UpcomingBanner({ upcomingCount }: Props) {
  if (upcomingCount <= 0) return null;
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
        padding: 'var(--space-3) var(--space-5)', background: 'var(--color-warning-100)',
        borderBottom: '2px solid var(--color-warning-600)',
      }}
    >
      <Clock size={18} color="var(--color-warning-700)" strokeWidth={2} />
      <span style={{ color: 'var(--color-warning-700)', fontWeight: 600 }}>
        {upcomingCount} operación(es) vencen en los próximos 7 días.
      </span>
    </div>
  );
}

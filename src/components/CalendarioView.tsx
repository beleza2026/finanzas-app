import { useState } from 'react';
import { CalendarDays, Trash2 } from 'lucide-react';
import { useLocalStorageState } from '../lib/useLocalStorageState';

const CAL_IDS_KEY = 'pipeline_inmobiliario_calendarios_v1';

function buildEmbedUrl(calendarIds: string[]): string {
  const params = calendarIds.map((id) => 'src=' + encodeURIComponent(id.trim())).join('&');
  return (
    'https://calendar.google.com/calendar/embed?' + params +
    '&mode=WEEK&showTitle=0&showPrint=0&showTabs=0&showTz=0&wkst=2' +
    '&showCalendars=' + (calendarIds.length > 1 ? '1' : '0') +
    '&ctz=America%2FArgentina%2FBuenos_Aires'
  );
}

export default function CalendarioView() {
  const [calendarIds, setCalendarIds] = useLocalStorageState<string[]>(CAL_IDS_KEY, () => []);
  const [draft, setDraft] = useState('');

  function addCalendar() {
    const id = draft.trim();
    if (!id) return;
    if (calendarIds.includes(id)) { setDraft(''); return; }
    setCalendarIds((prev) => [...prev, id]);
    setDraft('');
  }
  function removeCalendar(id: string) {
    setCalendarIds((prev) => prev.filter((c) => c !== id));
  }

  return (
    <div>
      <p style={{ maxWidth: 640, color: 'var(--color-neutral-700)', marginTop: 0 }}>
        La semana completa de tus calendarios de Google, en vivo. Agregá el ID de cada calendario que quieras ver acá.
      </p>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-kicker">Calendarios agregados</div>
        {calendarIds.length === 0 && (
          <p style={{ fontSize: 13.5, color: 'var(--color-neutral-600)', margin: '4px 0 12px' }}>
            Todavía no agregaste ninguno.
          </p>
        )}
        {calendarIds.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 'var(--space-3)' }}>
            {calendarIds.map((id) => (
              <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 12.5 }}>
                <span style={{ flex: 1, overflowWrap: 'anywhere' }}>{id}</span>
                <button className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger-700)' }} onClick={() => removeCalendar(id)}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            className="input" type="text" style={{ flex: 1, minWidth: 220 }}
            placeholder="tu-email@gmail.com o ID de calendario"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addCalendar(); }}
          />
          <button className="btn btn-primary" onClick={addCalendar}>+ Agregar calendario</button>
        </div>
        <p style={{ fontSize: 12, color: 'var(--color-neutral-500)', marginTop: 'var(--space-3)', marginBottom: 0 }}>
          El ID lo sacás desde Google Calendar → engranaje (Configuración) → elegí el calendario a la izquierda →
          "Integrar calendario" → "ID de calendario" (para tu calendario principal, normalmente es tu email de Gmail).
          Podés agregar más de uno — se superponen en la misma semana.
        </p>
      </div>

      {calendarIds.length > 0 ? (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <iframe
            title="Calendario de la semana"
            src={buildEmbedUrl(calendarIds)}
            style={{ width: '100%', height: 640, border: 0, display: 'block' }}
          />
        </div>
      ) : (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: 'var(--space-6)', color: 'var(--color-neutral-500)' }}>
          <CalendarDays size={28} />
          <span style={{ fontSize: 13.5 }}>Agregá un calendario arriba para ver la semana acá.</span>
        </div>
      )}

      <p style={{ fontSize: 12, color: 'var(--color-neutral-500)', marginTop: 'var(--space-3)' }}>
        Para que se vea, tenés que estar logueado con esa cuenta de Google en el mismo navegador — en tu celu/PC
        donde ya usás Gmail, funciona directo.
      </p>
    </div>
  );
}

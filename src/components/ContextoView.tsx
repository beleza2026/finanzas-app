import type { ContextDataState } from '../lib/useContextData';

interface Props {
  data: ContextDataState;
}

export default function ContextoView({ data }: Props) {
  const { dolar, weather, futbol, news } = data;
  const independienteText = futbol.data.independienteNext
    ? `Independiente ${futbol.data.independienteNext.local ? 'vs' : '@'} ${futbol.data.independienteNext.rival} — ${futbol.data.independienteNext.date}`
    : 'Sin próximo partido informado.';

  return (
    <div>
      <p style={{ maxWidth: 640, color: 'var(--color-neutral-700)', marginTop: 0 }}>
        Este link funciona igual desde la PC y desde el celular — abrilo en el navegador del teléfono y usá "Agregar a
        pantalla de inicio" para tenerlo como un acceso directo.
      </p>
      <div className="dash-cards" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-4)' }}>
        <div className="card">
          <div className="card-kicker">Cotización del dólar (Argentina)</div>
          {dolar.loading && <div className="card-body">Cargando…</div>}
          {!dolar.loading && dolar.error && (
            <div className="card-body">
              No se pudo obtener la cotización ahora.{' '}
              <a href="https://dolarapi.com" target="_blank" rel="noopener noreferrer">Ver en dolarapi.com</a>
            </div>
          )}
          {!dolar.loading && !dolar.error && (
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {dolar.data.map((d, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-neutral-200)', paddingBottom: 4 }}>
                  <span>{d.nombre}</span>
                  <strong>{d.venta}</strong>
                </div>
              ))}
              <span style={{ fontSize: 11, color: 'var(--color-neutral-700)' }}>Fuente: dolarapi.com</span>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-kicker">Clima</div>
          {weather.loading && <div className="card-body">Cargando…</div>}
          {!weather.loading && weather.error && <div className="card-body">No se pudo obtener el clima ahora.</div>}
          {!weather.loading && !weather.error && (
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Buenos Aires</span><strong>{weather.data.ar}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Miami</span><strong>{weather.data.miami}</strong></div>
              <span style={{ fontSize: 11, color: 'var(--color-neutral-700)' }}>Fuente: open-meteo.com</span>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-kicker">Fútbol argentino</div>
          {futbol.loading && <div className="card-body">Cargando…</div>}
          {!futbol.loading && futbol.error && (
            <div className="card-body">
              No se pudo obtener resultados ahora.{' '}
              <a href={futbol.fallbackLink} target="_blank" rel="noopener noreferrer">Ver en vivo</a>
            </div>
          )}
          {!futbol.loading && !futbol.error && (
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-neutral-700)' }}>HOY — CON EQUIPOS ARGENTINOS</div>
              {futbol.data.todayMatches.length === 0 && <span style={{ fontSize: 13 }}>Sin partidos hoy.</span>}
              {futbol.data.todayMatches.map((m, i) => (
                <span key={i} style={{ fontSize: 13 }}>
                  {m.home} vs {m.away}{m.time ? ` — ${m.time}` : ''}
                  <span style={{ marginLeft: 6, fontSize: 11, color: 'var(--color-neutral-700)' }}>({m.competition})</span>
                </span>
              ))}
              <div className="hr" style={{ margin: '4px 0' }} />
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-neutral-700)' }}>PRÓXIMO DE INDEPENDIENTE</div>
              <span style={{ fontSize: 13 }}>{independienteText}</span>
              <span style={{ fontSize: 11, color: 'var(--color-neutral-700)' }}>Fuente: thesportsdb.com</span>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-kicker">Noticias del sector inmobiliario</div>
          {news.loading && <div className="card-body">Cargando…</div>}
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {news.data.map((n, i) => (
              <a key={i} href={n.link} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, lineHeight: 1.3, display: 'block' }}>
                {n.title}
              </a>
            ))}
            {!news.loading && (
              <span style={{ fontSize: 11, color: 'var(--color-neutral-700)', marginTop: 4 }}>{news.sourceLabel}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

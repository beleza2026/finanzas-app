import type { ContextDataState } from '../lib/useContextData';
import { TABLA_ANUAL_LINK, F1_FALLBACK_LINK } from '../lib/contextData';

interface Props {
  data: ContextDataState;
}

export default function ContextoView({ data }: Props) {
  const { dolar, weather, futbol, f1, news } = data;
  const independienteText = futbol.data.independienteNext
    ? `Independiente ${futbol.data.independienteNext.local ? 'vs' : '@'} ${futbol.data.independienteNext.rival} — ${futbol.data.independienteNext.date}${futbol.data.independienteNext.time ? ` ${futbol.data.independienteNext.time}` : ''}`
    : 'Sin próximo partido informado.';

  return (
    <div>
      <p style={{ maxWidth: 640, color: 'var(--color-neutral-700)', marginTop: 0 }}>
        Este link funciona igual desde la PC y desde el celular — abrilo en el navegador del teléfono y usá "Agregar a
        pantalla de inicio" para tenerlo como un acceso directo.
      </p>

      <div className="dash-cards" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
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
      </div>

      {/* ---- Fútbol ---- */}
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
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
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-neutral-700)' }}>
              HOY — PRIMERA DIVISIÓN, COPA ARGENTINA Y COPAS INTERNACIONALES CON EQUIPOS ARGENTINOS
            </div>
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

            {futbol.data.standings.length > 0 && (() => {
              const zonaA = futbol.data.standings.filter((r) => r.zone === 'Zona A').sort((a, b) => a.rank - b.rank);
              const zonaB = futbol.data.standings.filter((r) => r.zone === 'Zona B').sort((a, b) => a.rank - b.rank);
              const sinClasificar = futbol.data.standings.filter((r) => r.zone === 'Sin clasificar');
              const ZoneTable = ({ title, rows }: { title: string; rows: typeof zonaA }) => (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-neutral-700)', marginBottom: 6 }}>{title}</div>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="table" style={{ width: '100%', minWidth: 260 }}>
                      <thead>
                        <tr><th>#</th><th>Equipo</th><th>PJ</th><th>Dif.</th><th>Pts</th></tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.team}>
                            <td>{r.rank}</td>
                            <td>{r.team}</td>
                            <td>{r.played}</td>
                            <td>{r.goalDiff > 0 ? '+' : ''}{r.goalDiff}</td>
                            <td style={{ fontWeight: 700 }}>{r.points}</td>
                          </tr>
                        ))}
                        {rows.length === 0 && <tr><td colSpan={5} style={{ fontSize: 12, color: 'var(--color-neutral-600)' }}>Sin datos.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
              return (
                <>
                  <div className="hr" style={{ margin: '4px 0' }} />
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-neutral-700)' }}>
                    TABLA DE POSICIONES — TORNEO APERTURA 2026, DOS ZONAS
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-4)' }}>
                    <ZoneTable title="ZONA A" rows={zonaA} />
                    <ZoneTable title="ZONA B" rows={zonaB} />
                  </div>
                  {sinClasificar.length > 0 && (
                    <span style={{ fontSize: 11, color: 'var(--color-neutral-600)' }}>
                      Sin poder ubicar en una zona: {sinClasificar.map((r) => r.team).join(', ')}.
                    </span>
                  )}
                </>
              );
            })()}
            <span style={{ fontSize: 11, color: 'var(--color-neutral-700)' }}>
              Tabla anual (no disponible por API — es un cálculo propio de AFA):{' '}
              <a href={TABLA_ANUAL_LINK} target="_blank" rel="noopener noreferrer">verla en Promiedos</a>
              {' · '}Fuente: thesportsdb.com
            </span>
          </div>
        )}
      </div>

      {/* ---- Fórmula 1 ---- */}
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
        <div className="card-kicker">Fórmula 1</div>
        {f1.loading && <div className="card-body">Cargando…</div>}
        {!f1.loading && f1.error && (
          <div className="card-body">
            No se pudo obtener el calendario de F1 ahora.{' '}
            <a href={F1_FALLBACK_LINK} target="_blank" rel="noopener noreferrer">Ver en Formula1.com</a>
          </div>
        )}
        {!f1.loading && !f1.error && (
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-neutral-700)' }}>PRÓXIMA CARRERA</div>
            {f1.data.nextRace ? (
              <span style={{ fontSize: 13 }}>
                {f1.data.nextRace.name} — {f1.data.nextRace.circuit} — {f1.data.nextRace.date}{f1.data.nextRace.time ? ` ${f1.data.nextRace.time}` : ''}
              </span>
            ) : (
              <span style={{ fontSize: 13 }}>Temporada sin carreras pendientes.</span>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-4)', marginTop: 4 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-neutral-700)', marginBottom: 6 }}>PILOTOS</div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table" style={{ width: '100%', minWidth: 240 }}>
                    <thead><tr><th>#</th><th>Piloto</th><th>Pts</th></tr></thead>
                    <tbody>
                      {f1.data.driverStandings.map((d) => (
                        <tr key={d.position}><td>{d.position}</td><td>{d.driver}</td><td style={{ fontWeight: 700 }}>{d.points}</td></tr>
                      ))}
                      {f1.data.driverStandings.length === 0 && <tr><td colSpan={3} style={{ fontSize: 12, color: 'var(--color-neutral-600)' }}>Sin datos.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-neutral-700)', marginBottom: 6 }}>EQUIPOS</div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table" style={{ width: '100%', minWidth: 240 }}>
                    <thead><tr><th>#</th><th>Equipo</th><th>Pts</th></tr></thead>
                    <tbody>
                      {f1.data.constructorStandings.map((c) => (
                        <tr key={c.position}><td>{c.position}</td><td>{c.team}</td><td style={{ fontWeight: 700 }}>{c.points}</td></tr>
                      ))}
                      {f1.data.constructorStandings.length === 0 && <tr><td colSpan={3} style={{ fontSize: 12, color: 'var(--color-neutral-600)' }}>Sin datos.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <span style={{ fontSize: 11, color: 'var(--color-neutral-700)' }}>Fuente: api.jolpi.ca (Ergast/Jolpica F1)</span>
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
  );
}

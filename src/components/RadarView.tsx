import { useMemo } from 'react';
import { Compass, ExternalLink } from 'lucide-react';
import { useLocalStorageState } from '../lib/useLocalStorageState';
import {
  AMENITY_OPTIONS, ANTIGUEDAD_OPTIONS, PARTIDOS_GBA, TIPO_OPTIONS,
  blankRadarFilters, buildRadarResults, radarChips, type RadarFilters,
} from '../lib/radarSearch';

const RADAR_KEY = 'pipeline_inmobiliario_radar_v1';

function field(label: string, children: React.ReactNode) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}

export default function RadarView() {
  const [filters, setFilters] = useLocalStorageState<RadarFilters>(RADAR_KEY, blankRadarFilters);

  function patch(p: Partial<RadarFilters>) {
    setFilters((prev) => ({ ...prev, ...p }));
  }
  function toggleAmenity(a: string) {
    setFilters((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(a) ? prev.amenities.filter((x) => x !== a) : [...prev.amenities, a],
    }));
  }

  const results = useMemo(() => buildRadarResults(filters), [filters]);
  const chips = useMemo(() => radarChips(filters), [filters]);

  return (
    <div>
      <p style={{ maxWidth: 640, color: 'var(--color-neutral-700)', marginTop: 0 }}>
        Capital Federal y GBA. Cargá los filtros que te interesen y el buscador arma al instante los links de
        resultados en Mercado Libre Inmuebles, ZonaProp, Argenprop y una búsqueda combinada — sin login, sin API.
      </p>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-kicker">Operación</div>
        <div className="seg" style={{ marginBottom: 'var(--space-4)' }}>
          <div
            className={`seg-opt ${filters.operacion === 'venta' ? 'active' : ''}`}
            onClick={() => patch({ operacion: 'venta' })}
          >
            Venta
          </div>
          <div
            className={`seg-opt ${filters.operacion === 'alquiler' ? 'active' : ''}`}
            onClick={() => patch({ operacion: 'alquiler' })}
          >
            Alquiler
          </div>
        </div>

        <div className="card-kicker">Tipo de propiedad</div>
        <div style={{ marginBottom: 'var(--space-4)', maxWidth: 320 }}>
          {field('Tipo', (
            <select className="input" value={filters.tipo} onChange={(e) => patch({ tipo: e.target.value as RadarFilters['tipo'] })}>
              {TIPO_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          ))}
        </div>

        <div className="card-kicker">Ubicación — Capital y GBA</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
          {field('Partido / zona', (
            <select className="input" value={filters.partido} onChange={(e) => patch({ partido: e.target.value })}>
              <option value="">Capital + GBA (todo)</option>
              {PARTIDOS_GBA.map((g) => (
                <optgroup key={g.group} label={g.group}>
                  {g.options.map((o) => <option key={o} value={o}>{o}</option>)}
                </optgroup>
              ))}
            </select>
          ))}
          {field('Barrio', (
            <input className="input" type="text" placeholder="Ej: Palermo, Nordelta…" value={filters.barrio} onChange={(e) => patch({ barrio: e.target.value })} />
          ))}
        </div>

        <div className="card-kicker">Presupuesto</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
          {field('Moneda', (
            <select className="input" value={filters.moneda} onChange={(e) => patch({ moneda: e.target.value as RadarFilters['moneda'] })}>
              <option value="USD">USD — dólares</option>
              <option value="ARS">ARS — pesos</option>
            </select>
          ))}
          {field('Precio mínimo', (
            <input className="input" type="number" min={0} placeholder="0" value={filters.precioMin || ''} onChange={(e) => patch({ precioMin: Number(e.target.value) })} />
          ))}
          {field('Precio máximo', (
            <input className="input" type="number" min={0} placeholder="Sin tope" value={filters.precioMax || ''} onChange={(e) => patch({ precioMax: Number(e.target.value) })} />
          ))}
        </div>

        <div className="card-kicker">Ambientes y superficie</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
          {field('Ambientes desde', (
            <input className="input" type="number" min={0} placeholder="Ej: 2" value={filters.ambMin || ''} onChange={(e) => patch({ ambMin: Number(e.target.value) })} />
          ))}
          {field('Dormitorios desde', (
            <input className="input" type="number" min={0} placeholder="Ej: 1" value={filters.dormMin || ''} onChange={(e) => patch({ dormMin: Number(e.target.value) })} />
          ))}
          {field('Baños desde', (
            <input className="input" type="number" min={0} placeholder="Ej: 1" value={filters.banosMin || ''} onChange={(e) => patch({ banosMin: Number(e.target.value) })} />
          ))}
          {field('Cochera', (
            <select className="input" value={filters.cochera} onChange={(e) => patch({ cochera: e.target.value as RadarFilters['cochera'] })}>
              <option value="">Indistinto</option>
              <option value="si">Con cochera</option>
              <option value="no">Sin cochera</option>
            </select>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
          {field('Superficie cubierta (m²)', (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input className="input" type="number" min={0} placeholder="Mín." value={filters.m2Min || ''} onChange={(e) => patch({ m2Min: Number(e.target.value) })} />
              <span style={{ color: 'var(--color-neutral-500)' }}>—</span>
              <input className="input" type="number" min={0} placeholder="Máx." value={filters.m2Max || ''} onChange={(e) => patch({ m2Max: Number(e.target.value) })} />
            </div>
          ))}
          {field('Superficie de lote (m²)', (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input className="input" type="number" min={0} placeholder="Mín." value={filters.loteMin || ''} onChange={(e) => patch({ loteMin: Number(e.target.value) })} />
              <span style={{ color: 'var(--color-neutral-500)' }}>—</span>
              <input className="input" type="number" min={0} placeholder="Máx." value={filters.loteMax || ''} onChange={(e) => patch({ loteMax: Number(e.target.value) })} />
            </div>
          ))}
        </div>
        <div style={{ maxWidth: 320, marginBottom: 'var(--space-4)' }}>
          {field('Antigüedad', (
            <select className="input" value={filters.antiguedad} onChange={(e) => patch({ antiguedad: e.target.value })}>
              <option value="">Indistinto</option>
              {ANTIGUEDAD_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          ))}
        </div>

        <div className="card-kicker">Extras</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {AMENITY_OPTIONS.map((a) => {
            const active = filters.amenities.includes(a);
            return (
              <span
                key={a}
                className={`tag ${active ? 'tag-info' : ''}`}
                style={{ cursor: 'pointer', padding: '6px 12px', fontSize: 12 }}
                onClick={() => toggleAmenity(a)}
              >
                {a}
              </span>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 'var(--space-3)', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Compass size={20} /> Resultados
        </h2>
        <button
          className="btn btn-ghost"
          style={{ fontSize: 12 }}
          onClick={() => setFilters(blankRadarFilters())}
        >
          Limpiar filtros
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 'var(--space-4)' }}>
        {chips.map((c, i) => (
          <span key={i} className="tag">{c.label}: <strong>{c.value}</strong></span>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {results.map((r) => (
          <div key={r.name} className="card" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 16 }}>{r.name}</div>
              <div style={{ fontSize: 13, color: 'var(--color-neutral-600)', marginTop: 2 }}>{r.desc}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-neutral-500)', marginTop: 4, overflowWrap: 'anywhere' }}>{r.url}</div>
            </div>
            <a href={r.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
              Abrir búsqueda <ExternalLink size={14} />
            </a>
          </div>
        ))}
      </div>

      <p style={{ fontSize: 12.5, color: 'var(--color-neutral-600)', background: 'var(--color-warning-100)', padding: 'var(--space-3)', borderRadius: 'var(--radius-sm)', marginTop: 'var(--space-4)' }}>
        <strong>Cómo leer esto:</strong> el link de Mercado Libre aplica el rango de precio directo en la URL.
        ZonaProp y Argenprop abren la búsqueda por ubicación y tipo ya filtrada — precio, ambientes y extras se
        ajustan con un clic dentro del propio portal, porque sus filtros no viajan de forma confiable en la URL.
        La búsqueda combinada usa Google para cubrir los tres portales a la vez con todos los criterios como texto.
      </p>
    </div>
  );
}

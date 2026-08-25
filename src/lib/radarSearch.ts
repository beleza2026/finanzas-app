// Buscador de propiedades (Capital Federal + GBA) — genera links de búsqueda ya
// filtrados hacia los portales inmobiliarios más usados en Argentina, sin login ni API.
// No hace scraping: arma URLs con el formato real que usa cada portal.

export type RadarOperacion = 'venta' | 'alquiler';

export type RadarTipo =
  | 'todos' | 'departamento' | 'casa' | 'ph' | 'terreno' | 'local' | 'oficina'
  | 'cochera' | 'quinta' | 'barrioprivado' | 'campo' | 'deposito' | 'fondodecomercio';

export interface RadarFilters {
  operacion: RadarOperacion;
  tipo: RadarTipo;
  partido: string;
  barrio: string;
  moneda: 'ARS' | 'USD';
  precioMin: number;
  precioMax: number;
  ambMin: number;
  dormMin: number;
  banosMin: number;
  cochera: '' | 'si' | 'no';
  m2Min: number;
  m2Max: number;
  loteMin: number;
  loteMax: number;
  antiguedad: string;
  amenities: string[];
}

export function blankRadarFilters(): RadarFilters {
  return {
    operacion: 'venta',
    tipo: 'todos',
    partido: '',
    barrio: '',
    moneda: 'USD',
    precioMin: 0,
    precioMax: 0,
    ambMin: 0,
    dormMin: 0,
    banosMin: 0,
    cochera: '',
    m2Min: 0,
    m2Max: 0,
    loteMin: 0,
    loteMax: 0,
    antiguedad: '',
    amenities: [],
  };
}

export const PARTIDOS_GBA: { group: string; options: string[] }[] = [
  { group: 'Capital Federal', options: ['Capital Federal'] },
  { group: 'GBA Norte', options: ['Vicente López', 'San Isidro', 'San Fernando', 'Tigre', 'Escobar', 'Pilar', 'Malvinas Argentinas', 'San Miguel', 'José C. Paz'] },
  { group: 'GBA Oeste', options: ['Tres de Febrero', 'Morón', 'Hurlingham', 'Ituzaingó', 'Merlo', 'Moreno', 'La Matanza'] },
  { group: 'GBA Sur', options: ['Avellaneda', 'Lanús', 'Lomas de Zamora', 'Quilmes', 'Almirante Brown', 'Berazategui', 'Esteban Echeverría', 'Florencio Varela', 'San Vicente'] },
];

export const TIPO_OPTIONS: { value: RadarTipo; label: string }[] = [
  { value: 'todos', label: 'Todos los tipos' },
  { value: 'departamento', label: 'Departamento' },
  { value: 'casa', label: 'Casa' },
  { value: 'ph', label: 'PH' },
  { value: 'terreno', label: 'Terreno / Lote' },
  { value: 'local', label: 'Local comercial' },
  { value: 'oficina', label: 'Oficina' },
  { value: 'cochera', label: 'Cochera' },
  { value: 'quinta', label: 'Quinta / Country' },
  { value: 'barrioprivado', label: 'Barrio privado' },
  { value: 'campo', label: 'Campo' },
  { value: 'deposito', label: 'Depósito / Galpón' },
  { value: 'fondodecomercio', label: 'Fondo de comercio' },
];

const TIPO_LABELS: Record<RadarTipo, string> = Object.fromEntries(
  TIPO_OPTIONS.map((t) => [t.value, t.label]),
) as Record<RadarTipo, string>;

const TIPO_SLUGS: Record<RadarTipo, { ml: string; zp: string; ap: string }> = {
  todos:            { ml: '',                     zp: 'inmuebles',                     ap: '' },
  departamento:     { ml: 'departamentos',         zp: 'departamentos',                 ap: 'departamentos' },
  casa:             { ml: 'casas',                 zp: 'casas',                         ap: 'casas' },
  ph:               { ml: 'ph',                    zp: 'ph',                            ap: 'ph' },
  terreno:          { ml: 'terrenos',               zp: 'terrenos',                      ap: 'terrenos' },
  local:            { ml: 'locales-comerciales',    zp: 'locales',                       ap: 'locales-comerciales' },
  oficina:          { ml: 'oficinas',                zp: 'oficinas',                     ap: 'oficinas-comerciales' },
  cochera:          { ml: 'cocheras',                zp: 'cocheras',                     ap: 'cocheras' },
  quinta:           { ml: 'quintas-y-countries',      zp: 'quintas',                     ap: 'quintas' },
  barrioprivado:    { ml: 'barrios-privados',         zp: 'countries-y-barrios-privados', ap: 'barrios-privados' },
  campo:            { ml: 'campos',                  zp: 'campos',                       ap: 'campos' },
  deposito:         { ml: 'depositos-y-galpones',     zp: 'depositos',                   ap: 'depositos' },
  fondodecomercio:  { ml: 'fondo-de-comercio',        zp: 'fondo-de-comercio',           ap: 'fondo-de-comercio' },
};

const OP_LABELS: Record<RadarOperacion, string> = { venta: 'Venta', alquiler: 'Alquiler' };
const OP_SLUGS: Record<RadarOperacion, { ml: string; zp: string; ap: string }> = {
  venta:    { ml: 'venta',    zp: 'venta',    ap: 'venta' },
  alquiler: { ml: 'alquiler', zp: 'alquiler', ap: 'alquiler' },
};

const GOOGLE_SITES = ['inmuebles.mercadolibre.com.ar', 'zonaprop.com.ar', 'argenprop.com'];

function slugify(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function fmtMoney(n: number, cur: 'ARS' | 'USD'): string {
  if (!n) return '';
  return (cur === 'ARS' ? 'AR$ ' : 'US$ ') + n.toLocaleString('es-AR');
}

export function locationLabel(f: RadarFilters): string {
  const parts = [f.barrio, f.partido].filter(Boolean);
  return parts.length ? parts.join(', ') : 'Capital + GBA';
}

function locationSlug(f: RadarFilters): string {
  return slugify(f.barrio) || slugify(f.partido) || '';
}

function buildMercadoLibre(f: RadarFilters): string {
  const tipoSlug = TIPO_SLUGS[f.tipo].ml;
  const opSlug = OP_SLUGS[f.operacion].ml;
  const loc = locationSlug(f);
  const parts = ['https://inmuebles.mercadolibre.com.ar'];
  if (tipoSlug) parts.push(tipoSlug);
  parts.push(opSlug);
  if (loc) parts.push(loc);
  let url = parts.join('/') + '/';
  if (f.precioMin || f.precioMax) {
    url += '_PriceRange_' + Math.floor(f.precioMin || 0) + f.moneda + '-' + Math.floor(f.precioMax || 0) + f.moneda;
  }
  return url;
}

function buildZonaprop(f: RadarFilters): string {
  const segs = [TIPO_SLUGS[f.tipo].zp, OP_SLUGS[f.operacion].zp];
  const loc = locationSlug(f);
  if (loc) segs.push(loc);
  return 'https://www.zonaprop.com.ar/' + segs.join('-') + '.html';
}

function buildArgenprop(f: RadarFilters): string {
  const tipoSlug = TIPO_SLUGS[f.tipo].ap;
  const parts = ['https://www.argenprop.com'];
  if (tipoSlug) parts.push(tipoSlug);
  parts.push(OP_SLUGS[f.operacion].ap);
  const loc = locationSlug(f);
  if (loc) parts.push(loc);
  return parts.join('/');
}

function buildGoogleQuery(f: RadarFilters): string {
  const bits: string[] = [];
  bits.push(f.tipo === 'todos' ? 'propiedad' : TIPO_LABELS[f.tipo]);
  bits.push('en ' + OP_LABELS[f.operacion].toLowerCase());
  const loc = locationLabel(f);
  bits.push(loc === 'Capital + GBA' ? 'Capital Federal y GBA' : loc);
  if (f.ambMin) bits.push(f.ambMin + '+ ambientes');
  if (f.dormMin) bits.push(f.dormMin + '+ dormitorios');
  if (f.banosMin) bits.push(f.banosMin + '+ baños');
  if (f.cochera === 'si') bits.push('con cochera');
  if (f.cochera === 'no') bits.push('sin cochera');
  if (f.m2Min || f.m2Max) bits.push((f.m2Min || '0') + '-' + (f.m2Max || '+') + ' m2 cubiertos');
  if (f.loteMin || f.loteMax) bits.push((f.loteMin || '0') + '-' + (f.loteMax || '+') + ' m2 de lote');
  if (f.precioMin || f.precioMax) {
    bits.push((f.precioMin ? fmtMoney(f.precioMin, f.moneda) : '') + (f.precioMax ? ' a ' + fmtMoney(f.precioMax, f.moneda) : ' o menos'));
  }
  if (f.antiguedad) bits.push(f.antiguedad.toLowerCase());
  f.amenities.forEach((a) => bits.push(a.toLowerCase()));
  const siteFilter = '(' + GOOGLE_SITES.map((s) => 'site:' + s).join(' OR ') + ')';
  return 'https://www.google.com/search?q=' + encodeURIComponent(bits.join(' ') + ' ' + siteFilter);
}

export interface RadarResult {
  name: string;
  desc: string;
  url: string;
}

export function buildRadarResults(f: RadarFilters): RadarResult[] {
  return [
    { name: 'Mercado Libre Inmuebles', desc: 'Filtra tipo, operación, ubicación y precio directo en la URL.', url: buildMercadoLibre(f) },
    { name: 'ZonaProp', desc: 'Abre la búsqueda por tipo, operación y ubicación ya aplicada.', url: buildZonaprop(f) },
    { name: 'Argenprop', desc: 'Abre la búsqueda por tipo, operación y ubicación ya aplicada.', url: buildArgenprop(f) },
    { name: 'Búsqueda combinada (Google)', desc: 'Cruza los tres portales a la vez con todos los criterios como texto.', url: buildGoogleQuery(f) },
  ];
}

export interface RadarChip { label: string; value: string }

export function radarChips(f: RadarFilters): RadarChip[] {
  const chips: RadarChip[] = [
    { label: 'Operación', value: OP_LABELS[f.operacion] },
    { label: 'Tipo', value: TIPO_LABELS[f.tipo] },
    { label: 'Ubicación', value: locationLabel(f) },
  ];
  if (f.precioMin || f.precioMax) {
    chips.push({ label: 'Precio', value: (f.precioMin ? fmtMoney(f.precioMin, f.moneda) : '0') + ' – ' + (f.precioMax ? fmtMoney(f.precioMax, f.moneda) : '∞') });
  }
  if (f.ambMin) chips.push({ label: 'Ambientes', value: f.ambMin + '+' });
  if (f.dormMin) chips.push({ label: 'Dormitorios', value: f.dormMin + '+' });
  if (f.banosMin) chips.push({ label: 'Baños', value: f.banosMin + '+' });
  if (f.cochera) chips.push({ label: 'Cochera', value: f.cochera === 'si' ? 'Sí' : 'No' });
  if (f.m2Min || f.m2Max) chips.push({ label: 'm² cub.', value: (f.m2Min || '0') + '–' + (f.m2Max || '∞') });
  if (f.loteMin || f.loteMax) chips.push({ label: 'm² lote', value: (f.loteMin || '0') + '–' + (f.loteMax || '∞') });
  if (f.antiguedad) chips.push({ label: 'Antigüedad', value: f.antiguedad });
  f.amenities.forEach((a) => chips.push({ label: 'Extra', value: a }));
  return chips;
}

export const AMENITY_OPTIONS = [
  'Apto crédito', 'Apto profesional', 'Admite mascotas', 'Amoblado',
  'Pileta', 'Balcón / terraza', 'A estrenar', 'Al agua', 'Al lago',
];

export const ANTIGUEDAD_OPTIONS = [
  'A estrenar / en construcción', 'Hasta 5 años', 'Hasta 10 años', 'Hasta 20 años', 'Más de 20 años',
];

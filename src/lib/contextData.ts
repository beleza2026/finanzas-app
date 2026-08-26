import { todayStr } from './calculations';

// --- Dólar (Argentina) ---------------------------------------------------

export interface DolarRow {
  nombre: string;
  venta: string;
}

export async function fetchDolar(): Promise<DolarRow[]> {
  const res = await fetch('https://dolarapi.com/v1/dolares');
  const data: Array<{ casa: string; nombre: string; venta: number }> = await res.json();
  const wanted = ['oficial', 'blue'];
  return data
    .filter((d) => wanted.includes(d.casa))
    .map((d) => ({ nombre: d.nombre, venta: 'ARS ' + Math.round(d.venta).toLocaleString('es-AR') }));
}

// --- Clima -----------------------------------------------------------------

function weatherCodeText(code: number): string {
  if (code === 0) return 'Despejado';
  if ([1, 2, 3].includes(code)) return 'Parcialmente nublado';
  if ([45, 48].includes(code)) return 'Niebla';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'Lluvia';
  if ([71, 73, 75, 85, 86].includes(code)) return 'Nieve';
  if ([95, 96, 99].includes(code)) return 'Tormenta';
  return 'N/D';
}

interface OpenMeteoResponse {
  current_weather: { temperature: number; weathercode: number };
}

async function fetchWeatherFor(lat: number, lon: number): Promise<string> {
  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`,
  );
  const data: OpenMeteoResponse = await res.json();
  return `${Math.round(data.current_weather.temperature)}°C, ${weatherCodeText(data.current_weather.weathercode)}`;
}

export async function fetchWeather(): Promise<{ ar: string; miami: string }> {
  const [ar, miami] = await Promise.all([
    fetchWeatherFor(-34.61, -58.38),
    fetchWeatherFor(25.76, -80.19),
  ]);
  return { ar, miami };
}

// --- Fútbol argentino --------------------------------------------------------

export interface TodayMatch {
  home: string;
  away: string;
  time: string;
  competition: string;
}

export interface IndependienteNext {
  rival: string;
  date: string;
  time: string;
  local: boolean;
  competition: string;
}

export interface FutbolData {
  todayMatches: TodayMatch[];
  independienteNext: IndependienteNext | null;
}

export const FUTBOL_FALLBACK_LINK = 'https://www.promiedos.com.ar/primera';
/**
 * Tabla de posiciones — después de 3 intentos de traerla por API (TheSportsDB no modela
 * el formato de dos zonas de la Liga Profesional 2026, y no hay forma de verificar desde
 * este entorno si sus datos están al día), se linkea directo a fuentes que sí la tienen
 * bien y en vivo, en vez de seguir arriesgando mostrar algo mal armado como si fuera correcto.
 */
export const STANDINGS_LINKS = [
  { label: 'Promiedos', url: 'https://www.promiedos.com.ar/primera' },
  { label: 'ESPN', url: 'https://www.espn.com.ar/futbol/posiciones/_/liga/arg.1' },
  { label: 'TyC Sports', url: 'https://www.tycsports.com/futbol/liga-profesional' },
];
/** No hay API gratuita confiable para la tabla anual (es una construcción propia de AFA, no un torneo de TheSportsDB). */
export const TABLA_ANUAL_LINK = 'https://www.promiedos.com.ar/primera';

interface SportsDbEvent {
  strHomeTeam: string;
  strAwayTeam: string;
  strTime?: string;
  dateEvent: string;
  strLeague: string;
}
interface SportsDbTeam {
  idTeam: string;
  strTeam: string;
  strCountry: string;
}

const COPA_ARGENTINA_ID = '4500';
const LIBERTADORES_ID = '4501';
const SUDAMERICANA_ID = '4724';

async function fetchLeagueDayMatches(leagueQuery: string, today: string, competition: string): Promise<TodayMatch[]> {
  const res = await fetch(
    'https://www.thesportsdb.com/api/v1/json/3/eventsday.php?d=' + today + '&l=' + encodeURIComponent(leagueQuery),
  );
  const data: { events?: SportsDbEvent[] } = await res.json();
  return (data.events ?? []).map((e) => ({
    home: e.strHomeTeam,
    away: e.strAwayTeam,
    time: e.strTime ? e.strTime.slice(0, 5) : '',
    competition,
  }));
}

/**
 * Copa Libertadores y Copa Sudamericana son torneos de clubes de todo Sudamérica: la
 * mayoría de los partidos del día NO tienen equipos argentinos. Se filtra consultando el
 * país real de cada equipo (no por coincidencia de nombre, que da falsos positivos —
 * ej. "Estudiantes de Mérida" o "Racing Club de Montevideo" no son argentinos).
 */
async function lookupIsArgentine(teamName: string, cache: Map<string, Promise<boolean>>): Promise<boolean> {
  let pending = cache.get(teamName);
  if (!pending) {
    pending = fetch('https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=' + encodeURIComponent(teamName))
      .then((r) => r.json())
      .then((data: { teams?: SportsDbTeam[] }) => (data.teams ?? []).some((t) => t.strCountry === 'Argentina'))
      .catch(() => false);
    cache.set(teamName, pending);
  }
  return pending;
}

async function filterArgentineMatches(matches: TodayMatch[]): Promise<TodayMatch[]> {
  const cache = new Map<string, Promise<boolean>>();
  const isArIndex = await Promise.all(
    matches.map(async (m) => (await lookupIsArgentine(m.home, cache)) || (await lookupIsArgentine(m.away, cache))),
  );
  return matches.filter((_, i) => isArIndex[i]);
}

export async function fetchFutbol(): Promise<FutbolData> {
  const today = todayStr();

  const [primera, copaArgentina, libertadores, sudamericana] = await Promise.allSettled([
    fetchLeagueDayMatches('Argentine Primera Division', today, 'Primera División'),
    fetchLeagueDayMatches(COPA_ARGENTINA_ID, today, 'Copa Argentina'),
    fetchLeagueDayMatches(LIBERTADORES_ID, today, 'Copa Libertadores'),
    fetchLeagueDayMatches(SUDAMERICANA_ID, today, 'Copa Sudamericana'),
  ]);

  // Si las cuatro fuentes de partidos del día fallaron (red caída, no un día sin partidos),
  // no mostramos un "sin partidos hoy" engañoso — se propaga el error y la UI cae al link de respaldo.
  if ([primera, copaArgentina, libertadores, sudamericana].every((r) => r.status === 'rejected')) {
    throw new Error('No se pudo obtener ninguna fuente de partidos del día.');
  }

  const [libertadoresAr, sudamericanaAr] = await Promise.all([
    libertadores.status === 'fulfilled' ? filterArgentineMatches(libertadores.value) : Promise.resolve([]),
    sudamericana.status === 'fulfilled' ? filterArgentineMatches(sudamericana.value) : Promise.resolve([]),
  ]);

  const todayMatches: TodayMatch[] = [
    ...(primera.status === 'fulfilled' ? primera.value : []),
    ...(copaArgentina.status === 'fulfilled' ? copaArgentina.value : []),
    ...libertadoresAr,
    ...sudamericanaAr,
  ];

  // El próximo partido de Independiente es un extra — si esta consulta puntual falla,
  // no debe tirar abajo los partidos del día ni la tabla que sí se pudieron traer.
  let independienteNext: IndependienteNext | null = null;
  try {
    const teamRes = await fetch(
      'https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=' + encodeURIComponent('Independiente'),
    );
    const teamData: { teams?: SportsDbTeam[] } = await teamRes.json();
    const team =
      teamData.teams?.find((t) => t.strCountry === 'Argentina' && t.strTeam === 'Independiente') ??
      teamData.teams?.find((t) => t.strCountry === 'Argentina');
    if (team) {
      const nextRes = await fetch('https://www.thesportsdb.com/api/v1/json/3/eventsnext.php?id=' + team.idTeam);
      const nextData: { events?: SportsDbEvent[] } = await nextRes.json();
      const ev = nextData.events?.[0];
      if (ev) {
        independienteNext = {
          rival: ev.strHomeTeam === 'Independiente' ? ev.strAwayTeam : ev.strHomeTeam,
          date: ev.dateEvent,
          time: ev.strTime ? ev.strTime.slice(0, 5) : '',
          local: ev.strHomeTeam === 'Independiente',
          competition: ev.strLeague,
        };
      }
    }
  } catch {
    // deja independienteNext en null — no es crítico
  }

  return { todayMatches, independienteNext };
}

// --- Fórmula 1 ---------------------------------------------------------------

export interface F1Race {
  name: string;
  circuit: string;
  round: string;
  date: string;
  time: string;
}
export interface F1DriverStanding {
  position: string;
  driver: string;
  team: string;
  points: string;
}
export interface F1ConstructorStanding {
  position: string;
  team: string;
  points: string;
}
export interface F1Data {
  nextRace: F1Race | null;
  driverStandings: F1DriverStanding[];
  constructorStandings: F1ConstructorStanding[];
}

export const F1_FALLBACK_LINK = 'https://www.formula1.com/en/results.html/2026/races.html';

const F1_BASE = 'https://api.jolpi.ca/ergast/f1';

interface ErgastRace {
  raceName: string;
  round: string;
  date: string;
  time?: string;
  Circuit: { circuitName: string };
}
interface ErgastDriverStanding {
  position: string;
  points: string;
  Driver: { givenName: string; familyName: string };
  Constructors: { name: string }[];
}
interface ErgastConstructorStanding {
  position: string;
  points: string;
  Constructor: { name: string };
}

export async function fetchF1(): Promise<F1Data> {
  const today = todayStr();
  const [scheduleRes, driversRes, constructorsRes] = await Promise.allSettled([
    fetch(F1_BASE + '/current.json').then((r) => r.json()),
    fetch(F1_BASE + '/current/driverStandings.json').then((r) => r.json()),
    fetch(F1_BASE + '/current/constructorStandings.json').then((r) => r.json()),
  ]);

  // Si las tres llamadas fallaron (red caída), no mostramos "sin datos" como si la
  // temporada estuviera vacía — se propaga el error y la UI cae al link de respaldo.
  if ([scheduleRes, driversRes, constructorsRes].every((r) => r.status === 'rejected')) {
    throw new Error('No se pudo obtener ninguna fuente de datos de F1.');
  }

  let nextRace: F1Race | null = null;
  if (scheduleRes.status === 'fulfilled') {
    const races: ErgastRace[] = scheduleRes.value?.MRData?.RaceTable?.Races ?? [];
    const upcoming = races.find((r) => r.date >= today);
    if (upcoming) {
      nextRace = {
        name: upcoming.raceName,
        circuit: upcoming.Circuit?.circuitName ?? '',
        round: upcoming.round,
        date: upcoming.date,
        time: upcoming.time ? upcoming.time.slice(0, 5) + ' UTC' : '',
      };
    }
  }

  let driverStandings: F1DriverStanding[] = [];
  if (driversRes.status === 'fulfilled') {
    const list: ErgastDriverStanding[] =
      driversRes.value?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings ?? [];
    driverStandings = list.map((d) => ({
      position: d.position,
      driver: d.Driver.givenName + ' ' + d.Driver.familyName,
      team: d.Constructors?.[0]?.name ?? '',
      points: d.points,
    }));
  }

  let constructorStandings: F1ConstructorStanding[] = [];
  if (constructorsRes.status === 'fulfilled') {
    const list: ErgastConstructorStanding[] =
      constructorsRes.value?.MRData?.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings ?? [];
    constructorStandings = list.map((c) => ({ position: c.position, team: c.Constructor.name, points: c.points }));
  }

  return { nextRace, driverStandings, constructorStandings };
}

// --- Noticias del sector inmobiliario ----------------------------------------

export interface NewsItem {
  title: string;
  link: string;
}

export const NEWS_FALLBACK: NewsItem[] = [
  { title: 'Reporte Inmobiliario (Argentina)', link: 'https://www.reporteinmobiliario.com' },
  { title: 'Clarín Inmuebles', link: 'https://www.clarin.com/inmuebles/' },
  { title: 'The Real Deal — Miami', link: 'https://therealdeal.com/miami/' },
  { title: 'Miami Association of Realtors', link: 'https://www.miamirealtors.com/newsroom/' },
];

export async function fetchNews(): Promise<{ items: NewsItem[]; sourceLabel: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(
      'https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent('https://therealdeal.com/miami/feed/'),
      { signal: controller.signal },
    );
    const data: { status: string; items?: NewsItem[] } = await res.json();
    if (data.status === 'ok' && data.items && data.items.length) {
      return { items: data.items.slice(0, 5).map((i) => ({ title: i.title, link: i.link })), sourceLabel: 'Fuente: The Real Deal Miami' };
    }
    throw new Error('empty');
  } finally {
    clearTimeout(timeout);
  }
}

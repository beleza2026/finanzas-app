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
}

export interface IndependienteNext {
  rival: string;
  date: string;
  local: boolean;
  competition: string;
}

export interface FutbolData {
  todayMatches: TodayMatch[];
  independienteNext: IndependienteNext | null;
}

export const FUTBOL_FALLBACK_LINK = 'https://www.promiedos.com.ar/primera';

interface SportsDbEvent {
  strHomeTeam: string;
  strAwayTeam: string;
  strTime?: string;
  dateEvent: string;
  strLeague: string;
}
interface SportsDbTeam {
  idTeam: string;
  strCountry: string;
}

export async function fetchFutbol(): Promise<FutbolData> {
  const today = todayStr();
  const res = await fetch(
    'https://www.thesportsdb.com/api/v1/json/3/eventsday.php?d=' +
      today +
      '&l=' +
      encodeURIComponent('Argentine Primera Division'),
  );
  const data: { events?: SportsDbEvent[] } = await res.json();
  const todayMatches: TodayMatch[] = (data.events ?? []).map((e) => ({
    home: e.strHomeTeam,
    away: e.strAwayTeam,
    time: e.strTime ? e.strTime.slice(0, 5) : '',
  }));

  let independienteNext: IndependienteNext | null = null;
  const teamRes = await fetch(
    'https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=' + encodeURIComponent('Independiente'),
  );
  const teamData: { teams?: SportsDbTeam[] } = await teamRes.json();
  const team = teamData.teams?.find((t) => t.strCountry === 'Argentina');
  if (team) {
    const nextRes = await fetch('https://www.thesportsdb.com/api/v1/json/3/eventsnext.php?id=' + team.idTeam);
    const nextData: { events?: SportsDbEvent[] } = await nextRes.json();
    const ev = nextData.events?.[0];
    if (ev) {
      independienteNext = {
        rival: ev.strHomeTeam === 'Independiente' ? ev.strAwayTeam : ev.strHomeTeam,
        date: ev.dateEvent,
        local: ev.strHomeTeam === 'Independiente',
        competition: ev.strLeague,
      };
    }
  }

  return { todayMatches, independienteNext };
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

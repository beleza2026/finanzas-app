import { useEffect, useState } from 'react';
import {
  fetchDolar, fetchWeather, fetchFutbol, fetchF1, fetchNews,
  NEWS_FALLBACK, FUTBOL_FALLBACK_LINK,
  type DolarRow, type FutbolData, type F1Data, type NewsItem,
} from './contextData';

interface AsyncSlice<T> {
  loading: boolean;
  error: boolean;
  data: T;
}

export interface ContextDataState {
  dolar: AsyncSlice<DolarRow[]>;
  weather: AsyncSlice<{ ar: string; miami: string }>;
  futbol: AsyncSlice<FutbolData> & { fallbackLink: string };
  f1: AsyncSlice<F1Data>;
  news: AsyncSlice<NewsItem[]> & { sourceLabel: string };
}

const EMPTY_FUTBOL: FutbolData = { todayMatches: [], independienteNext: null, standings: [] };
const EMPTY_F1: F1Data = { nextRace: null, driverStandings: [], constructorStandings: [] };

const INITIAL: ContextDataState = {
  dolar: { loading: true, error: false, data: [] },
  weather: { loading: true, error: false, data: { ar: '', miami: '' } },
  futbol: { loading: true, error: false, data: EMPTY_FUTBOL, fallbackLink: '' },
  f1: { loading: true, error: false, data: EMPTY_F1 },
  news: { loading: true, error: false, data: [], sourceLabel: '' },
};

/** Loads dólar/clima/fútbol/F1/noticias independently on mount — each with its own loading/error state. */
export function useContextData(): ContextDataState {
  const [state, setState] = useState<ContextDataState>(INITIAL);

  useEffect(() => {
    let cancelled = false;

    fetchDolar()
      .then((data) => { if (!cancelled) setState((s) => ({ ...s, dolar: { loading: false, error: false, data } })); })
      .catch(() => { if (!cancelled) setState((s) => ({ ...s, dolar: { loading: false, error: true, data: [] } })); });

    fetchWeather()
      .then(({ ar, miami }) => { if (!cancelled) setState((s) => ({ ...s, weather: { loading: false, error: false, data: { ar, miami } } })); })
      .catch(() => { if (!cancelled) setState((s) => ({ ...s, weather: { loading: false, error: true, data: { ar: '', miami: '' } } })); });

    fetchFutbol()
      .then((data) => { if (!cancelled) setState((s) => ({ ...s, futbol: { loading: false, error: false, data, fallbackLink: '' } })); })
      .catch(() => { if (!cancelled) setState((s) => ({ ...s, futbol: { loading: false, error: true, data: EMPTY_FUTBOL, fallbackLink: FUTBOL_FALLBACK_LINK } })); });

    fetchF1()
      .then((data) => { if (!cancelled) setState((s) => ({ ...s, f1: { loading: false, error: false, data } })); })
      .catch(() => { if (!cancelled) setState((s) => ({ ...s, f1: { loading: false, error: true, data: EMPTY_F1 } })); });

    fetchNews()
      .then(({ items, sourceLabel }) => { if (!cancelled) setState((s) => ({ ...s, news: { loading: false, error: false, data: items, sourceLabel } })); })
      .catch(() => { if (!cancelled) setState((s) => ({ ...s, news: { loading: false, error: false, data: NEWS_FALLBACK, sourceLabel: 'Accesos directos (no se pudo cargar el feed en vivo)' } })); });

    return () => { cancelled = true; };
  }, []);

  return state;
}

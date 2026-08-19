import { useEffect, useState } from 'react';
import {
  fetchDolar, fetchWeather, fetchFutbol, fetchNews,
  NEWS_FALLBACK, FUTBOL_FALLBACK_LINK,
  type DolarRow, type FutbolData, type NewsItem,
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
  news: AsyncSlice<NewsItem[]> & { sourceLabel: string };
}

const INITIAL: ContextDataState = {
  dolar: { loading: true, error: false, data: [] },
  weather: { loading: true, error: false, data: { ar: '', miami: '' } },
  futbol: { loading: true, error: false, data: { todayMatches: [], independienteNext: null }, fallbackLink: '' },
  news: { loading: true, error: false, data: [], sourceLabel: '' },
};

/** Loads dólar/clima/fútbol/noticias independently on mount — each with its own loading/error state. */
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
      .catch(() => { if (!cancelled) setState((s) => ({ ...s, futbol: { loading: false, error: true, data: { todayMatches: [], independienteNext: null }, fallbackLink: FUTBOL_FALLBACK_LINK } })); });

    fetchNews()
      .then(({ items, sourceLabel }) => { if (!cancelled) setState((s) => ({ ...s, news: { loading: false, error: false, data: items, sourceLabel } })); })
      .catch(() => { if (!cancelled) setState((s) => ({ ...s, news: { loading: false, error: false, data: NEWS_FALLBACK, sourceLabel: 'Accesos directos (no se pudo cargar el feed en vivo)' } })); });

    return () => { cancelled = true; };
  }, []);

  return state;
}

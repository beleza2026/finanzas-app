import { useEffect, useState } from 'react';

const THEME_KEY = 'pipeline_inmobiliario_theme_v1';

export type ThemeChoice = 'light' | 'dark' | 'system';

function readStored(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'light' || v === 'dark') return v;
  } catch {
    // ignore — falls through to 'system'
  }
  return 'system';
}

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches === true;
}

/** Effective appearance right now — resolves 'system' against the OS preference. */
export function isDark(theme: ThemeChoice): boolean {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  return systemPrefersDark();
}

/**
 * Theme choice persisted to localStorage. 'system' means no explicit pick — the CSS
 * follows prefers-color-scheme on its own and this hook removes the `data-theme`
 * attribute so nothing overrides it.
 */
export function useTheme() {
  const [theme, setTheme] = useState<ThemeChoice>(readStored);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
    try {
      if (theme === 'system') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, theme);
    } catch {
      // storage unavailable — theme still applies for this session
    }
  }, [theme]);

  function toggle() {
    setTheme(isDark(theme) ? 'light' : 'dark');
  }

  return { theme, isDark: isDark(theme), setTheme, toggle };
}

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'pulsecode-theme';

export function normalizeThemePreference(raw: string | null | undefined): ThemePreference {
  if (raw === 'light' || raw === 'dark' || raw === 'system') {
    return raw;
  }
  return 'system';
}

export function getStoredThemePreference(
  storage?: Pick<Storage, 'getItem'> | null
): ThemePreference {
  try {
    return normalizeThemePreference(storage?.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'system';
  }
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean
): ResolvedTheme {
  if (preference === 'dark') return 'dark';
  if (preference === 'light') return 'light';
  return systemPrefersDark ? 'dark' : 'light';
}

export function persistThemePreference(
  preference: ThemePreference,
  storage?: Pick<Storage, 'setItem'> | null
): ThemePreference {
  try {
    storage?.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Ignore storage access errors (e.g. private mode or sandboxed iframe)
  }
  return preference;
}

export function getInitialDarkMode(
  storage?: Pick<Storage, 'getItem'> | null,
  prefersDark = false
): boolean {
  const pref = getStoredThemePreference(storage);
  return resolveTheme(pref, prefersDark) === 'dark';
}

export function persistThemeMode(
  isDark: boolean,
  storage?: Pick<Storage, 'setItem'> | null
): 'light' | 'dark' {
  const mode = isDark ? 'dark' : 'light';
  persistThemePreference(mode, storage);
  return mode;
}

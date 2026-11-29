import test from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME_STORAGE_KEY,
  normalizeThemePreference,
  getStoredThemePreference,
  resolveTheme,
  persistThemePreference,
} from './theme';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

test('normalizeThemePreference defaults invalid or missing values to system', () => {
  assert.equal(normalizeThemePreference(null), 'system');
  assert.equal(normalizeThemePreference(undefined), 'system');
  assert.equal(normalizeThemePreference('bogus'), 'system');
  assert.equal(normalizeThemePreference('light'), 'light');
  assert.equal(normalizeThemePreference('dark'), 'dark');
  assert.equal(normalizeThemePreference('system'), 'system');
});

test('resolveTheme respects Light | Dark | System and prefers-color-scheme', () => {
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('system', true), 'dark');
  assert.equal(resolveTheme('system', false), 'light');
});

test('persistThemePreference writes Light | Dark | System into localStorage', () => {
  const storage = createMemoryStorage();
  assert.equal(getStoredThemePreference(storage), 'system');

  persistThemePreference('dark', storage);
  assert.equal(storage.getItem(THEME_STORAGE_KEY), 'dark');
  assert.equal(getStoredThemePreference(storage), 'dark');

  persistThemePreference('system', storage);
  assert.equal(storage.getItem(THEME_STORAGE_KEY), 'system');
  assert.equal(getStoredThemePreference(storage), 'system');

  persistThemePreference('light', storage);
  assert.equal(storage.getItem(THEME_STORAGE_KEY), 'light');
  assert.equal(getStoredThemePreference(storage), 'light');
});

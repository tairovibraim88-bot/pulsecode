import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHORTCUT_REGISTRY,
  detectIsApplePlatform,
  formatKeyCombo,
  filterShortcuts,
  isEditableEventTarget,
} from './shortcutsRegistry';

test('detectIsApplePlatform identifies macOS/iOS vs Windows/Linux', () => {
  assert.equal(detectIsApplePlatform('MacIntel'), true);
  assert.equal(detectIsApplePlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), true);
  assert.equal(detectIsApplePlatform('Win32'), false);
  assert.equal(detectIsApplePlatform('Linux x86_64'), false);
});

test('formatKeyCombo renders OS-aware keycaps', () => {
  const macCaps = formatKeyCombo(['Mod', 'Shift', 'K'], true);
  assert.deepEqual(
    macCaps.map((k) => k.label),
    ['⌘', '⇧', 'K']
  );

  const winCaps = formatKeyCombo(['Mod', 'Shift', 'K'], false);
  assert.deepEqual(
    winCaps.map((k) => k.label),
    ['Ctrl', 'Shift', 'K']
  );

  const macEnter = formatKeyCombo(['Enter'], true);
  assert.equal(macEnter[0].label, '↵');
  const winEnter = formatKeyCombo(['Enter'], false);
  assert.equal(winEnter[0].label, 'Enter');
});

test('filterShortcuts filters by contextual scope and search query including keycap labels', () => {
  const all = filterShortcuts(SHORTCUT_REGISTRY, { context: 'all', query: '' });
  assert.equal(all.length, SHORTCUT_REGISTRY.length);

  const paletteOnly = filterShortcuts(SHORTCUT_REGISTRY, { context: 'palette', query: '' });
  assert.ok(paletteOnly.length >= 3);
  assert.ok(paletteOnly.every((s) => s.context === 'palette'));

  const themeSearch = filterShortcuts(SHORTCUT_REGISTRY, { context: 'all', query: 'theme' });
  assert.ok(themeSearch.some((s) => s.id === 'global-cycle-theme'));

  const exactTheme = filterShortcuts(SHORTCUT_REGISTRY, { context: 'all', query: 'Cycle Color' });
  assert.equal(exactTheme.length, 1);
  assert.equal(exactTheme[0].id, 'global-cycle-theme');

  const ctrlSearch = filterShortcuts(SHORTCUT_REGISTRY, {
    context: 'all',
    query: 'Ctrl',
    isApple: false,
  });
  assert.ok(ctrlSearch.some((s) => s.id === 'global-command-palette'));
});

test('isEditableEventTarget prevents global ? shortcut hijack inside form controls', () => {
  assert.equal(isEditableEventTarget({ tagName: 'INPUT' }), true);
  assert.equal(isEditableEventTarget({ tagName: 'TEXTAREA' }), true);
  assert.equal(isEditableEventTarget({ tagName: 'SELECT' }), true);
  assert.equal(isEditableEventTarget({ tagName: 'DIV', isContentEditable: true }), true);
  assert.equal(isEditableEventTarget({ tagName: 'BUTTON' }), false);
  assert.equal(isEditableEventTarget({ tagName: 'BODY' }), false);
});

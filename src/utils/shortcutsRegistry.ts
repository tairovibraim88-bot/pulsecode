export type ShortcutContextId =
  | 'global'
  | 'palette'
  | 'pipelines'
  | 'logs'
  | 'navigation';

export type ShortcutCategory = 'General' | 'Actions' | 'Navigation' | 'Pipelines & Logs';

export type CanonicalKeyToken =
  | 'Mod'
  | 'Shift'
  | 'Alt'
  | 'Enter'
  | 'Esc'
  | 'ArrowUp'
  | 'ArrowDown'
  | 'Tab'
  | 'K'
  | '?'
  | '/'
  | 'T'
  | 'P'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5';

export interface ShortcutEntry {
  id: string;
  label: string;
  description: string;
  category: ShortcutCategory;
  context: ShortcutContextId;
  contextLabel: string;
  keys: CanonicalKeyToken[];
  secondaryKeys?: CanonicalKeyToken[];
  keywords: string[];
  actionId?:
    | 'open-palette'
    | 'open-shortcuts'
    | 'cycle-theme'
    | 'open-auth'
    | 'open-providers';
}

export const SHORTCUT_CONTEXT_FILTERS: Array<{
  id: ShortcutContextId | 'all';
  label: string;
}> = [
  { id: 'all', label: 'All Contexts' },
  { id: 'global', label: 'Global' },
  { id: 'palette', label: 'Command Palette' },
  { id: 'pipelines', label: 'Pipelines & Analyzer' },
  { id: 'logs', label: 'Live Logs' },
  { id: 'navigation', label: 'Navigation' },
];

export const SHORTCUT_REGISTRY: ShortcutEntry[] = [
  {
    id: 'global-command-palette',
    label: 'Open Command Palette',
    description: 'Search sections, trigger actions, switch themes, or open integrations from anywhere.',
    category: 'General',
    context: 'global',
    contextLabel: 'Global',
    keys: ['Mod', 'K'],
    keywords: ['command', 'palette', 'search', 'jump', 'modal', 'menu'],
    actionId: 'open-palette',
  },
  {
    id: 'global-shortcuts-help',
    label: 'Open Keyboard Shortcuts Cheat Sheet',
    description: 'View and search every PulseCode keyboard shortcut with OS-aware keycaps.',
    category: 'General',
    context: 'global',
    contextLabel: 'Global',
    keys: ['?'],
    keywords: ['shortcuts', 'cheat sheet', 'help', 'keys', 'hotkeys', 'modal'],
    actionId: 'open-shortcuts',
  },
  {
    id: 'global-cycle-theme',
    label: 'Cycle Color Theme (Light / Dark / System)',
    description: 'Switch between Light, Dark, and System OS appearance preferences.',
    category: 'Actions',
    context: 'global',
    contextLabel: 'Global',
    keys: ['Shift', 'T'],
    keywords: ['theme', 'light', 'dark', 'system', 'color', 'appearance'],
    actionId: 'cycle-theme',
  },
  {
    id: 'global-focus-logs-search',
    label: 'Focus Live Log Search',
    description: 'Jump directly to the Live Log Stream search bar to filter runner events.',
    category: 'Pipelines & Logs',
    context: 'logs',
    contextLabel: 'Live Logs',
    keys: ['/'],
    keywords: ['logs', 'search', 'filter', 'stdout', 'find', 'grep'],
  },
  {
    id: 'global-open-auth',
    label: 'Open Trial / Sign-In Portal',
    description: 'Launch the PulseCode sign-up and workspace authentication modal.',
    category: 'Actions',
    context: 'global',
    contextLabel: 'Global',
    keys: ['Mod', 'Shift', 'K'],
    keywords: ['auth', 'login', 'signup', 'trial', 'account'],
    actionId: 'open-auth',
  },
  {
    id: 'palette-next-item',
    label: 'Highlight Next Command',
    description: 'Move selection down through filtered Command Palette results.',
    category: 'General',
    context: 'palette',
    contextLabel: 'Command Palette',
    keys: ['ArrowDown'],
    keywords: ['down', 'next', 'navigate', 'select', 'palette'],
  },
  {
    id: 'palette-prev-item',
    label: 'Highlight Previous Command',
    description: 'Move selection up through filtered Command Palette results.',
    category: 'General',
    context: 'palette',
    contextLabel: 'Command Palette',
    keys: ['ArrowUp'],
    keywords: ['up', 'previous', 'navigate', 'select', 'palette'],
  },
  {
    id: 'palette-execute-item',
    label: 'Execute Highlighted Command',
    description: 'Run the active command or jump to the selected landing page section.',
    category: 'General',
    context: 'palette',
    contextLabel: 'Command Palette',
    keys: ['Enter'],
    keywords: ['run', 'execute', 'confirm', 'enter', 'palette'],
  },
  {
    id: 'modal-dismiss',
    label: 'Close Active Modal or Palette',
    description: 'Dismiss Command Palette, Keyboard Shortcuts, Auth, or Provider dialogs.',
    category: 'General',
    context: 'global',
    contextLabel: 'Global',
    keys: ['Esc'],
    keywords: ['close', 'escape', 'dismiss', 'cancel', 'exit'],
  },
  {
    id: 'modal-focus-trap',
    label: 'Move Focus Between Modal Controls',
    description: 'Cycle keyboard focus safely inside the active dialog.',
    category: 'General',
    context: 'palette',
    contextLabel: 'Command Palette',
    keys: ['Tab'],
    secondaryKeys: ['Shift', 'Tab'],
    keywords: ['focus', 'accessibility', 'tab', 'a11y', 'aria'],
  },
  {
    id: 'pipeline-sync-providers',
    label: 'Manage Git Service Providers',
    description: 'Open the GitHub, GitLab, and Bitbucket connection modal via quick actions.',
    category: 'Pipelines & Logs',
    context: 'pipelines',
    contextLabel: 'Pipelines & Analyzer',
    keys: ['Mod', 'Alt', 'P'],
    keywords: ['github', 'gitlab', 'bitbucket', 'provider', 'repo', 'sync'],
    actionId: 'open-providers',
  },
  {
    id: 'nav-top-sections',
    label: 'Jump to Dashboard Sections',
    description: 'Jump directly to Features (1), Analyzer (2), Pipelines (3), Benchmarks (4), or Status (5).',
    category: 'Navigation',
    context: 'navigation',
    contextLabel: 'Navigation',
    keys: ['Alt', '1'],
    secondaryKeys: ['Alt', '5'],
    keywords: ['navigate', 'scroll', 'benchmark', 'radar', 'status', 'pricing'],
  },
];

export function detectIsApplePlatform(platformOrUserAgent: string): boolean {
  const normalized = platformOrUserAgent.toLowerCase();
  return (
    normalized.includes('mac') ||
    normalized.includes('iphone') ||
    normalized.includes('ipad') ||
    normalized.includes('ipod')
  );
}

export interface FormattedKeycap {
  token: string;
  label: string;
  ariaLabel: string;
}

export function formatKeycapToken(
  token: string,
  isApple: boolean
): FormattedKeycap {
  switch (token) {
    case 'Mod':
      return isApple
        ? { token, label: '⌘', ariaLabel: 'Command' }
        : { token, label: 'Ctrl', ariaLabel: 'Control' };
    case 'Shift':
      return isApple
        ? { token, label: '⇧', ariaLabel: 'Shift' }
        : { token, label: 'Shift', ariaLabel: 'Shift' };
    case 'Alt':
      return isApple
        ? { token, label: '⌥', ariaLabel: 'Option' }
        : { token, label: 'Alt', ariaLabel: 'Alt' };
    case 'Enter':
      return isApple
        ? { token, label: '↵', ariaLabel: 'Return' }
        : { token, label: 'Enter', ariaLabel: 'Enter' };
    case 'ArrowUp':
      return { token, label: '↑', ariaLabel: 'Up Arrow' };
    case 'ArrowDown':
      return { token, label: '↓', ariaLabel: 'Down Arrow' };
    case 'Esc':
      return { token, label: 'Esc', ariaLabel: 'Escape' };
    case 'Tab':
      return isApple
        ? { token, label: '⇥', ariaLabel: 'Tab' }
        : { token, label: 'Tab', ariaLabel: 'Tab' };
    default:
      return { token, label: token, ariaLabel: token };
  }
}

export function formatKeyCombo(
  tokens: string[],
  isApple: boolean
): FormattedKeycap[] {
  return tokens.map((token) => formatKeycapToken(token, isApple));
}

export function filterShortcuts(
  registry: ShortcutEntry[],
  options: {
    query?: string;
    context?: ShortcutContextId | 'all';
    isApple?: boolean;
  }
): ShortcutEntry[] {
  const { query = '', context = 'all', isApple = true } = options;
  const normalizedQuery = query.trim().toLowerCase();

  return registry.filter((entry) => {
    if (context !== 'all' && entry.context !== context) {
      return false;
    }

    if (!normalizedQuery) return true;

    const formattedPrimary = formatKeyCombo(entry.keys, isApple)
      .map((k) => `${k.label} ${k.ariaLabel}`)
      .join(' ');
    const formattedAlt = formatKeyCombo(entry.keys, !isApple)
      .map((k) => `${k.label} ${k.ariaLabel}`)
      .join(' ');

    const haystack = [
      entry.label,
      entry.description,
      entry.category,
      entry.contextLabel,
      ...entry.keywords,
      formattedPrimary,
      formattedAlt,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function isEditableEventTarget(
  target: { tagName?: string; isContentEditable?: boolean } | null | undefined
): boolean {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const tag = (target.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

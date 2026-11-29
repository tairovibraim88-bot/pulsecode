import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Command,
  CreditCard,
  GitBranch,
  HelpCircle,
  Keyboard,
  Layers,
  Link2,
  MessageSquareQuote,
  Monitor,
  Moon,
  Radar,
  Search,
  Server,
  SlidersHorizontal,
  Sun,
  Terminal,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { filterPaletteCommands, type PaletteCommand } from '../utils/collaborationMetrics';
import type { ThemePreference } from '../utils/theme';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  themePreference: ThemePreference;
  onSelectTheme: (pref: ThemePreference) => void;
  onOpenAuth: (mode: 'signup' | 'demo') => void;
  onOpenProviderModal: () => void;
  onOpenShortcuts: () => void;
  onNavigateToSection: (sectionId: string) => void;
  onSwitchView: (view: 'overview' | 'sandbox') => void;
}

interface PaletteItem extends PaletteCommand {
  icon: React.ComponentType<{ className?: string }>;
  perform: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  themePreference,
  onSelectTheme,
  onOpenAuth,
  onOpenProviderModal,
  onOpenShortcuts,
  onNavigateToSection,
  onSwitchView,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const navigateToSection = (id: string) => {
    onClose();
    onNavigateToSection(id);
  };

  const items: PaletteItem[] = useMemo(
    () => [
      {
        id: 'act-open-sandbox',
        label: 'Open Live Sandbox View',
        description: 'Inspect runner console logs, auto-scaling policies, and cohort radar',
        group: 'Actions',
        keywords: ['sandbox', 'ops', 'console', 'telemetry', 'benchmarks', 'view'],
        shortcut: 'Sandbox',
        icon: Terminal,
        perform: () => {
          onClose();
          onSwitchView('sandbox');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
      },
      {
        id: 'act-open-overview',
        label: 'Open Overview Landing Page',
        description: 'Switch back to capabilities, interactive preview, pricing, and stories',
        group: 'Actions',
        keywords: ['overview', 'home', 'landing', 'pricing', 'view'],
        shortcut: 'Home',
        icon: Layers,
        perform: () => {
          onClose();
          onSwitchView('overview');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
      },
      {
        id: 'act-shortcuts',
        label: 'Keyboard Shortcuts Cheat Sheet',
        description: 'Open searchable shortcut guide with OS-aware keycaps and context filters',
        group: 'Actions',
        keywords: ['shortcuts', 'cheat sheet', 'hotkeys', 'keyboard', 'help', '?'],
        shortcut: '?',
        icon: Keyboard,
        perform: () => {
          onClose();
          onOpenShortcuts();
        },
      },
      {
        id: 'act-theme-light',
        label: `Theme: Light Mode${themePreference === 'light' ? ' (Active)' : ''}`,
        description: 'Switch appearance to light mode and save preference',
        group: 'Actions',
        keywords: ['theme', 'light', 'mode', 'appearance', 'day'],
        shortcut: 'Light',
        icon: Sun,
        perform: () => {
          onSelectTheme('light');
          onClose();
        },
      },
      {
        id: 'act-theme-dark',
        label: `Theme: Dark Mode${themePreference === 'dark' ? ' (Active)' : ''}`,
        description: 'Switch appearance to dark mode and save preference',
        group: 'Actions',
        keywords: ['theme', 'dark', 'mode', 'appearance', 'night'],
        shortcut: 'Dark',
        icon: Moon,
        perform: () => {
          onSelectTheme('dark');
          onClose();
        },
      },
      {
        id: 'act-theme-system',
        label: `Theme: System Auto${themePreference === 'system' ? ' (Active)' : ''}`,
        description: 'Follow OS prefers-color-scheme automatically with live updates',
        group: 'Actions',
        keywords: ['theme', 'system', 'os', 'auto', 'prefers-color-scheme'],
        shortcut: 'System',
        icon: Monitor,
        perform: () => {
          onSelectTheme('system');
          onClose();
        },
      },
      {
        id: 'act-signup',
        label: 'Start 14-Day Free Trial',
        description: 'Open sign-up portal with GitHub or work email',
        group: 'Actions',
        keywords: ['auth', 'signup', 'login', 'trial', 'account'],
        shortcut: 'Auth',
        icon: UserPlus,
        perform: () => {
          onClose();
          onOpenAuth('signup');
        },
      },
      {
        id: 'act-demo',
        label: 'Schedule Live Demo',
        description: 'Request an enterprise architecture walkthrough',
        group: 'Actions',
        keywords: ['demo', 'sales', 'enterprise', 'contact'],
        shortcut: 'Demo',
        icon: Activity,
        perform: () => {
          onClose();
          onOpenAuth('demo');
        },
      },
      {
        id: 'act-providers',
        label: 'Connect Git Provider (GitHub / GitLab / Bitbucket)',
        description: 'Link accounts and sync real-time repository pipelines',
        group: 'Actions',
        keywords: ['github', 'gitlab', 'bitbucket', 'provider', 'sync', 'integration'],
        shortcut: 'Sync',
        icon: Link2,
        perform: () => {
          onClose();
          onOpenProviderModal();
        },
      },
      {
        id: 'nav-features',
        label: 'Platform Features',
        description: 'Review security scanning, previews, and secret vault',
        group: 'Navigate',
        keywords: ['features', 'capabilities', 'security', 'bento'],
        icon: Layers,
        perform: () => navigateToSection('features'),
      },
      {
        id: 'nav-analyzer',
        label: 'Bottleneck Analyzer',
        description: 'Inspect CI YAML slowdowns and download PDF report',
        group: 'Navigate',
        keywords: ['analyzer', 'bottleneck', 'yaml', 'pdf', 'report'],
        icon: SlidersHorizontal,
        perform: () => navigateToSection('analyzer'),
      },
      {
        id: 'nav-pipelines',
        label: 'GitHub Pipeline Visualizer',
        description: 'Connect a repository and inspect branch deployment stages',
        group: 'Navigate',
        keywords: ['github', 'pipelines', 'repo', 'branches', 'deploy'],
        icon: GitBranch,
        perform: () => navigateToSection('pipelines'),
      },
      {
        id: 'nav-benchmarking',
        label: 'CI Pipeline Performance Benchmarking',
        description: 'Compare 0–100 radar performance metrics across industry cohorts',
        group: 'Navigate',
        keywords: ['benchmark', 'radar', 'cohort', 'dora', 'queue', 'recovery', 'score'],
        icon: Radar,
        perform: () => navigateToSection('benchmarking'),
      },
      {
        id: 'nav-live-logs',
        label: 'Live Log Stream',
        description: 'Watch real-time console output and simulate build alerts',
        group: 'Navigate',
        keywords: ['logs', 'console', 'stream', 'alerts', 'errors'],
        icon: Terminal,
        perform: () => navigateToSection('live-logs'),
      },
      {
        id: 'nav-collaboration',
        label: 'Team Collaboration Metrics',
        description: 'View PR review times and deployment frequency dashboard',
        group: 'Navigate',
        keywords: ['team', 'collaboration', 'pr', 'review', 'productivity', 'metrics'],
        icon: Users,
        perform: () => navigateToSection('collaboration'),
      },
      {
        id: 'nav-status',
        label: 'System Status & Telemetry',
        description: 'Check regional latency and global runner availability',
        group: 'Navigate',
        keywords: ['status', 'uptime', 'latency', 'telemetry', 'runners'],
        icon: Server,
        perform: () => navigateToSection('status'),
      },
      {
        id: 'nav-pricing',
        label: 'Pricing & Plan Comparison',
        description: 'Compare Hobby, Pro, and Enterprise monthly vs. annual tiers',
        group: 'Navigate',
        keywords: ['pricing', 'plans', 'billing', 'annual', 'monthly'],
        icon: CreditCard,
        perform: () => navigateToSection('pricing'),
      },
      {
        id: 'nav-testimonials',
        label: 'Customer Stories',
        description: 'Read case studies from engineering leaders',
        group: 'Navigate',
        keywords: ['testimonials', 'reviews', 'customers', 'proof'],
        icon: MessageSquareQuote,
        perform: () => navigateToSection('testimonials'),
      },
      {
        id: 'nav-faq',
        label: 'Frequently Asked Questions',
        description: 'Search integration, security, and billing answers',
        group: 'Navigate',
        keywords: ['faq', 'questions', 'help', 'docs'],
        icon: HelpCircle,
        perform: () => navigateToSection('faq'),
      },
    ],
    [
      themePreference,
      onClose,
      onNavigateToSection,
      onOpenAuth,
      onOpenProviderModal,
      onOpenShortcuts,
      onSelectTheme,
      onSwitchView,
    ]
  );

  const filteredItems = useMemo(
    () => filterPaletteCommands(items, query) as PaletteItem[],
    [items, query]
  );

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery('');
      setActiveIndex(0);
      const id = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus?.();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (filteredItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = filteredItems[activeIndex];
      if (chosen) chosen.perform();
    }
  };

  if (!isOpen) return null;

  const navigateItems = filteredItems.filter((item) => item.group === 'Navigate');
  const actionItems = filteredItems.filter((item) => item.group === 'Actions');

  return (
    <div
      className="pc-fade-enter fixed inset-0 z-[110] bg-slate-950/70 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4 pb-8"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="pc-panel-enter w-full max-w-2xl rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] shadow-2xl overflow-hidden"
      >
        {/* Search Bar */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-200 dark:border-zinc-800">
          <Search className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" />
          <input
            ref={inputRef}
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a section, switch theme, or open shortcuts..."
            aria-label="Search commands"
            className="w-full bg-transparent text-slate-900 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-500 text-sm sm:text-base focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[58vh] overflow-y-auto p-3 space-y-4">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-zinc-400">
              No matching commands for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <>
              {actionItems.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    Quick Actions
                  </div>
                  <div className="space-y-1">
                    {actionItems.map((item) => {
                      const flatIdx = filteredItems.findIndex((i) => i.id === item.id);
                      const isActive = flatIdx === activeIndex;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(flatIdx)}
                          onClick={item.perform}
                          className={`w-full px-3.5 py-2.5 rounded-lg text-left flex items-center justify-between gap-4 transition-colors ${
                            isActive
                              ? 'bg-blue-700 dark:bg-blue-600 text-white'
                              : 'text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800/80'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isActive ? 'text-white' : 'text-blue-700 dark:text-blue-400'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-semibold truncate">{item.label}</div>
                              <div
                                className={`text-xs truncate ${
                                  isActive ? 'text-blue-100' : 'text-slate-500 dark:text-zinc-400'
                                }`}
                              >
                                {item.description}
                              </div>
                            </div>
                          </div>
                          {item.shortcut && (
                            <span
                              className={`text-[11px] font-mono px-2 py-0.5 rounded-md shrink-0 ${
                                isActive
                                  ? 'bg-blue-600 dark:bg-blue-500 text-white'
                                  : 'bg-slate-100 dark:bg-[#090C10] text-slate-500 dark:text-zinc-400'
                              }`}
                            >
                              {item.shortcut}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {navigateItems.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    Jump to Section
                  </div>
                  <div className="space-y-1">
                    {navigateItems.map((item) => {
                      const flatIdx = filteredItems.findIndex((i) => i.id === item.id);
                      const isActive = flatIdx === activeIndex;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(flatIdx)}
                          onClick={item.perform}
                          className={`w-full px-3.5 py-2.5 rounded-lg text-left flex items-center justify-between gap-4 transition-colors ${
                            isActive
                              ? 'bg-blue-700 dark:bg-blue-600 text-white'
                              : 'text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800/80'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isActive ? 'text-white' : 'text-slate-500 dark:text-zinc-400'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-semibold truncate">{item.label}</div>
                              <div
                                className={`text-xs truncate ${
                                  isActive ? 'text-blue-100' : 'text-slate-500 dark:text-zinc-400'
                                }`}
                              >
                                {item.description}
                              </div>
                            </div>
                          </div>
                          <ArrowRight
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-white' : 'text-slate-400 dark:text-zinc-500'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-[#090C10] border-t border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400">
          <div className="flex items-center gap-4">
            <span>↑↓ Navigate</span>
            <span>↵ Execute</span>
            <span>Esc Close</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenShortcuts();
              }}
              className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-400 hover:underline font-medium"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>All Shortcuts (?)</span>
            </button>
            <span className="text-slate-300 dark:text-zinc-700" aria-hidden="true">|</span>
            <div className="flex items-center gap-1.5 font-mono">
              <Command className="w-3.5 h-3.5" />
              <span>Cmd+K / Ctrl+K</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

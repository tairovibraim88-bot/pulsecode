import React, { useEffect } from 'react';
import {
  ArrowRight,
  Menu,
  Monitor,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import type { ThemePreference } from '../utils/theme';

export type WorkspaceView = 'overview' | 'sandbox';
export type PrimaryNavTab = 'overview' | 'sandbox' | 'pricing' | 'stories';

interface NavbarProps {
  activeNavTab: PrimaryNavTab;
  onSelectNavTab: (tab: PrimaryNavTab) => void;
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
  onOpenAuth: (mode: 'signup' | 'demo' | 'signin') => void;
  onOpenCommandPalette: () => void;
  onOpenShortcuts: () => void;
}

const THEME_OPTIONS: Array<{
  id: ThemePreference;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

const CENTER_TABS: Array<{ id: PrimaryNavTab; label: string; hint: string }> = [
  { id: 'overview', label: 'Overview', hint: 'Platform & capabilities' },
  { id: 'sandbox', label: 'Sandbox', hint: 'YAML, logs, runners & radar' },
  { id: 'pricing', label: 'Pricing', hint: 'Tiers & cost calculator' },
  { id: 'stories', label: 'Stories', hint: 'Customer case studies' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeNavTab,
  onSelectNavTab,
  themePreference,
  setThemePreference,
  onOpenAuth,
  onOpenCommandPalette,
  onOpenShortcuts,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const handleTabClick = (tab: PrimaryNavTab) => {
    setMobileMenuOpen(false);
    onSelectNavTab(tab);
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header
      className={`sticky top-0 z-40 border-b border-slate-200 dark:border-zinc-800 transition-colors duration-200 ${
        mobileMenuOpen
          ? 'bg-white dark:bg-[#090C10]'
          : 'bg-white/95 dark:bg-[#090C10]/95 backdrop-blur-md'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Clean Single-Line Brand Wordmark */}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            handleTabClick('overview');
          }}
          className="text-slate-950 dark:text-white font-bold tracking-tight text-lg whitespace-nowrap shrink-0 hover:text-blue-700 dark:hover:text-blue-400 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md px-1 -mx-1"
        >
          PulseCode
        </a>

        {/* Zone 2: Desktop Single-Line Navigation Tabs */}
        <nav
          role="tablist"
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 shrink-0"
        >
          {CENTER_TABS.map((tab) => {
            const isActive = activeNavTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`nav-tab-${tab.id}`}
                onClick={() => handleTabClick(tab.id)}
                className={`relative px-3.5 py-2 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isActive
                    ? 'text-slate-950 dark:text-white bg-slate-100 dark:bg-zinc-800/90 font-semibold'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-zinc-900'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Desktop CTAs + Clean Mobile Menu Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenAuth('demo')}
            className="hidden lg:inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-zinc-200 border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-slate-400 dark:hover:border-zinc-500 hover:text-slate-950 dark:hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            Schedule Live Demo
          </button>

          <button
            type="button"
            onClick={() => onOpenAuth('signup')}
            className="hidden md:inline-flex min-h-[38px] px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#090C10]"
          >
            <span>Start Free Trial</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <div className="md:hidden flex items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              data-testid="mobile-menu-toggle"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-slate-800 dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-800 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              aria-label="Toggle Navigation Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Unified Mobile Navigation Drawer (< 768px) */}
      {mobileMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden fixed inset-x-0 top-14 bottom-0 bg-slate-950/45 backdrop-blur-xs z-40"
          />
          <div
            data-testid="mobile-nav-drawer"
            className="md:hidden absolute top-full left-0 right-0 bg-white dark:bg-[#0B0F14] border-b border-slate-200 dark:border-zinc-800 px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl flex flex-col gap-4 z-50 max-h-[calc(100dvh-3.5rem)] overflow-y-auto"
          >
          {/* Unified Primary Navigation */}
          <nav aria-label="Mobile primary navigation" className="flex flex-col gap-1.5">
            {CENTER_TABS.map((tab) => {
              const isActive = activeNavTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`mobile-nav-tab-${tab.id}`}
                  onClick={() => handleTabClick(tab.id)}
                  className={`min-h-[46px] w-full px-3.5 py-2.5 rounded-lg text-left flex items-center justify-between gap-3 transition-colors ${
                    isActive
                      ? 'bg-blue-700 dark:bg-blue-600 text-white'
                      : 'bg-slate-50 dark:bg-[#11161D] text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold">{tab.label}</div>
                    <div
                      className={`text-[11px] ${
                        isActive ? 'text-blue-100' : 'text-slate-500 dark:text-zinc-400'
                      }`}
                    >
                      {tab.hint}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              );
            })}
          </nav>

          {/* Primary & Secondary CTAs cleanly placed inside mobile drawer */}
          <div className="flex flex-col gap-2 pt-2 border-t border-slate-200 dark:border-zinc-800">
            <button
              type="button"
              data-testid="mobile-drawer-start-trial"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth('signup');
              }}
              className="min-h-[44px] w-full px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Start Free Trial</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth('demo');
              }}
              className="min-h-[44px] w-full py-2.5 text-xs font-semibold text-slate-900 dark:text-white bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg"
            >
              Schedule Live Demo
            </button>
          </div>

          {/* Appearance & Utilities */}
          <div className="flex flex-col gap-2 pt-2 border-t border-slate-200 dark:border-zinc-800">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Appearance
            </span>
            <div
              role="radiogroup"
              aria-label="Mobile theme preference"
              className="grid grid-cols-3 gap-1 p-1 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900"
            >
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = themePreference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setThemePreference(opt.id)}
                    className={`min-h-[44px] flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-medium transition-colors ${
                      selected
                        ? 'bg-white dark:bg-zinc-800 text-blue-700 dark:text-blue-400 shadow-xs'
                        : 'text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCommandPalette();
              }}
              className="min-h-[44px] py-2 text-xs font-semibold text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-zinc-900 rounded-lg"
            >
              Search (⌘K)
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenShortcuts();
              }}
              className="min-h-[44px] py-2 text-xs font-semibold text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-zinc-900 rounded-lg"
            >
              Hotkeys (?)
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth('signin');
              }}
              className="min-h-[44px] py-2 text-xs font-semibold text-slate-800 dark:text-zinc-100 border border-slate-300 dark:border-zinc-700 rounded-lg"
            >
              Sign In
            </button>
          </div>
        </div>
        </>
      )}
    </header>
  );
};

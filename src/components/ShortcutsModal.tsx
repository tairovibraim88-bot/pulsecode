import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Laptop, Play, Search, X } from 'lucide-react';
import {
  detectIsApplePlatform,
  filterShortcuts,
  formatKeyCombo,
  SHORTCUT_CONTEXT_FILTERS,
  SHORTCUT_REGISTRY,
  type ShortcutCategory,
  type ShortcutContextId,
  type ShortcutEntry,
} from '../utils/shortcutsRegistry';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeContextHint?: ShortcutContextId;
  onTriggerShortcutAction?: (actionId: NonNullable<ShortcutEntry['actionId']>) => void;
}

const CATEGORY_ORDER: ShortcutCategory[] = [
  'General',
  'Actions',
  'Pipelines & Logs',
  'Navigation',
];

const KeyComboCaps: React.FC<{
  tokens: string[];
  isApple: boolean;
}> = ({ tokens, isApple }) => {
  const caps = formatKeyCombo(tokens, isApple);
  const fullAria = caps.map((c) => c.ariaLabel).join(' plus ');
  return (
    <span className="inline-flex items-center gap-1" aria-label={fullAria}>
      {caps.map((cap, idx) => (
        <kbd
          key={`${cap.token}-${idx}`}
          className="min-w-[26px] h-7 px-2 inline-flex items-center justify-center rounded-md border border-slate-300 dark:border-zinc-700 bg-slate-100 dark:bg-[#090C10] text-slate-800 dark:text-zinc-100 font-mono text-xs font-semibold shadow-[0_1px_0_0_rgba(15,23,42,0.12)] dark:shadow-[0_1px_0_0_rgba(0,0,0,0.45)]"
        >
          {cap.label}
        </kbd>
      ))}
    </span>
  );
};

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  isOpen,
  onClose,
  activeContextHint = 'global',
  onTriggerShortcutAction,
}) => {
  const [query, setQuery] = useState('');
  const [contextFilter, setContextFilter] = useState<ShortcutContextId | 'all'>('all');
  const [isAppleOs, setIsAppleOs] = useState<boolean>(() => {
    if (typeof navigator === 'undefined') return true;
    const platformHint =
      (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ||
      navigator.platform ||
      navigator.userAgent ||
      '';
    return detectIsApplePlatform(platformHint);
  });

  const modalRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery('');
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus?.();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleDialogKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleDialogKeyDown, true);
    return () => window.removeEventListener('keydown', handleDialogKeyDown, true);
  }, [isOpen, onClose]);

  const filtered = useMemo(
    () =>
      filterShortcuts(SHORTCUT_REGISTRY, {
        query,
        context: contextFilter,
        isApple: isAppleOs,
      }),
    [query, contextFilter, isAppleOs]
  );

  const groupedByCategory = useMemo(() => {
    return CATEGORY_ORDER.map((category) => ({
      category,
      items: filtered.filter((item) => item.category === category),
    })).filter((group) => group.items.length > 0);
  }, [filtered]);

  if (!isOpen) return null;

  return (
    <div
      className="pc-fade-enter fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-sm flex items-start justify-center pt-[8vh] px-4 pb-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      aria-describedby="shortcuts-modal-desc"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        className="pc-panel-enter w-full max-w-3xl rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] shadow-2xl overflow-hidden flex flex-col max-h-[84vh]"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Keyboard className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="shortcuts-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-zinc-50"
              >
                Keyboard Shortcuts Cheat Sheet
              </h2>
              <p
                id="shortcuts-modal-desc"
                className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-0.5"
              >
                Search commands, filter by context, or trigger an action directly.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            {/* OS Keycap Layout Toggle */}
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#090C10] border border-slate-200 dark:border-zinc-800"
              role="group"
              aria-label="Keycap operating system layout"
            >
              <button
                type="button"
                onClick={() => setIsAppleOs(true)}
                aria-pressed={isAppleOs}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors ${
                  isAppleOs
                    ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-sm'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                macOS ⌘
              </button>
              <button
                type="button"
                onClick={() => setIsAppleOs(false)}
                aria-pressed={!isAppleOs}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors ${
                  !isAppleOs
                    ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-sm'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Win / Linux
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close keyboard shortcuts modal"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Contextual Filter Bar */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-[#090C10] border-b border-slate-200 dark:border-zinc-800 space-y-3">
          <div className="relative">
            <label htmlFor="shortcuts-search-input" className="sr-only">
              Search keyboard shortcuts
            </label>
            <Search className="w-4 h-4 text-blue-700 dark:text-blue-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="shortcuts-search-input"
              ref={searchInputRef}
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search shortcuts by action or key (e.g. ${isAppleOs ? '⌘' : 'Ctrl'}, theme, logs)...`}
              className="w-full min-h-[42px] pl-10 pr-24 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear shortcut search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-md text-xs text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter shortcuts by context"
            >
              {SHORTCUT_CONTEXT_FILTERS.map((ctx) => {
                const active = contextFilter === ctx.id;
                const isDetected = ctx.id === activeContextHint;
                return (
                  <button
                    key={ctx.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setContextFilter(ctx.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-blue-700 dark:bg-blue-600 text-white'
                        : 'bg-white dark:bg-[#11161D] border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span>{ctx.label}</span>
                    {isDetected && (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                          active
                            ? 'bg-blue-600 dark:bg-blue-500 text-white'
                            : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        Active
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <span
              data-testid="shortcuts-visible-count"
              className="text-xs font-mono text-slate-500 dark:text-zinc-400 tabular-nums"
            >
              {filtered.length} {filtered.length === 1 ? 'shortcut' : 'shortcuts'}
            </span>
          </div>
        </div>

        {/* Shortcut List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {groupedByCategory.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                No shortcuts match &ldquo;{query}&rdquo; in this context.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setContextFilter('all');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 text-xs font-semibold hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            groupedByCategory.map((group) => (
              <div key={group.category} className="space-y-2.5">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 px-1">
                  {group.category}
                </h3>
                <div className="divide-y divide-slate-200 dark:divide-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-800 overflow-hidden bg-white dark:bg-[#090C10]">
                  {group.items.map((entry) => {
                    const isActionable = Boolean(entry.actionId && onTriggerShortcutAction);
                    return (
                      <div
                        key={entry.id}
                        className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-[#11161D] transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                              {entry.label}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-[11px] font-mono text-slate-600 dark:text-zinc-300">
                              {entry.contextLabel}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                            {entry.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="flex items-center gap-1.5">
                            <KeyComboCaps tokens={entry.keys} isApple={isAppleOs} />
                            {entry.secondaryKeys && (
                              <>
                                <span className="text-xs text-slate-400 dark:text-zinc-500">–</span>
                                <KeyComboCaps tokens={entry.secondaryKeys} isApple={isAppleOs} />
                              </>
                            )}
                          </div>

                          {isActionable && entry.actionId && entry.actionId !== 'open-shortcuts' && (
                            <button
                              type="button"
                              onClick={() => {
                                const actionId = entry.actionId;
                                onClose();
                                if (actionId) {
                                  onTriggerShortcutAction?.(actionId);
                                }
                              }}
                              className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 text-blue-700 dark:text-blue-400 text-xs font-semibold flex items-center gap-1 transition-colors"
                            >
                              <Play className="w-3 h-3" />
                              <span>Run</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 dark:bg-[#090C10] border-t border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400">
          <div className="flex items-center gap-2">
            <Laptop className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            <span>
              Keycaps formatted for <strong className="text-slate-700 dark:text-zinc-200">{isAppleOs ? 'macOS' : 'Windows / Linux'}</strong>
            </span>
          </div>
          <div className="flex items-center gap-4 font-mono">
            <span>Tab to move</span>
            <span>Esc to close</span>
          </div>
        </div>
      </div>
    </div>
  );
};

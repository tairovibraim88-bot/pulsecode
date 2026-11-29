import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Code2,
  Copy,
  Download,
  Pause,
  Play,
  RefreshCw,
  Search,
  Terminal,
  Wrench,
  X,
  XOctagon,
} from 'lucide-react';
import {
  createBuildLogSequence,
  filterLogEvents,
  INITIAL_LOG_STREAM,
  serializeLogsToJson,
  splitLogMessageForHighlight,
  type LogLevel,
  type LogStreamEntry,
} from '../utils/telemetry';

import type { InlineStatusAlertState } from '../utils/statusAlert';
import { InlineStatusAlert } from './InlineStatusAlert';

interface LiveLogStreamProps {
  embedded?: boolean;
  logs?: LogStreamEntry[];
  onLogsChange?: React.Dispatch<React.SetStateAction<LogStreamEntry[]>>;
  onBuildStart?: (branch: string) => void;
  onBuildComplete: (outcome: 'success' | 'failure', branch: string, duration: string) => void;
  statusAlert?: InlineStatusAlertState | null;
  onDismissAlert?: () => void;
  externalFailureSignal?: { nonce: number } | null;
  onOpenYamlAnalyzer?: () => void;
}

const STREAM_HEARTBEAT_POOL: Array<{ level: LogLevel; stage: string; message: string }> = [
  {
    level: 'info',
    stage: 'cache',
    message: 'PulseCache synced 42 incremental AST chunks to edge storage (19ms).',
  },
  {
    level: 'info',
    stage: 'runner',
    message: 'Warm ARM64 runner pool scaled to 1,432 nodes in us-east-1.',
  },
  {
    level: 'warning',
    stage: 'deps',
    message: 'Peer dependency range drift noticed on @types/node; pinned to 22.14.0.',
  },
  {
    level: 'info',
    stage: 'preview',
    message: 'Ephemeral preview pr-421.pulsecode.dev TLS certificate renewed.',
  },
  {
    level: 'error',
    stage: 'webhook',
    message: 'Transient upstream GitHub rate-limit spike; auto-retried in 140ms (200 OK).',
  },
];

const LEVEL_STYLES: Record<LogLevel, { badge: string; label: string; rowBorder: string }> = {
  info: {
    badge: 'bg-blue-500/15 text-blue-300 border border-blue-500/30',
    label: 'INFO',
    rowBorder: 'border-l-blue-500/70',
  },
  warning: {
    badge: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
    label: 'WARN',
    rowBorder: 'border-l-amber-500/70',
  },
  error: {
    badge: 'bg-rose-500/15 text-rose-300 border border-rose-500/35',
    label: 'ERROR',
    rowBorder: 'border-l-rose-500/80',
  },
};

const ROOT_CAUSE_PATCH = `// tests/auth/token-rotation.spec.ts
- const client = createAuthClient({ clockSkewMs: 0, retries: 0 });
+ const client = createAuthClient({ clockSkewMs: 150, retries: 2, isolatedPort: true });
  await expect(client.rotateRefreshToken()).resolves.toMatchObject({ status: 'ok' });`;

const HighlightedText: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  const segments = splitLogMessageForHighlight(text, query);
  return (
    <>
      {segments.map((segment, index) =>
        segment.match ? (
          <mark
            key={index}
            className="bg-amber-400/30 text-amber-200 px-0.5 rounded font-semibold"
          >
            {segment.text}
          </mark>
        ) : (
          <React.Fragment key={index}>{segment.text}</React.Fragment>
        )
      )}
    </>
  );
};

export const LiveLogStream: React.FC<LiveLogStreamProps> = ({
  embedded = false,
  logs: controlledLogs,
  onLogsChange,
  onBuildStart,
  onBuildComplete,
  statusAlert,
  onDismissAlert,
  externalFailureSignal = null,
  onOpenYamlAnalyzer,
}) => {
  const [internalLogs, setInternalLogs] = useState<LogStreamEntry[]>(INITIAL_LOG_STREAM);
  const logs = controlledLogs ?? internalLogs;
  const setLogs = onLogsChange ?? setInternalLogs;
  const [levelFilter, setLevelFilter] = useState<LogLevel | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isStreaming, setIsStreaming] = useState(true);
  const [runningOutcome, setRunningOutcome] = useState<'success' | 'failure' | null>(null);
  const [focusedFailureId, setFocusedFailureId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedFix, setCopiedFix] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const heartbeatIdxRef = useRef(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeTimersRef = useRef<number[]>([]);
  const lastSignalNonceRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      activeTimersRef.current.forEach((id) => window.clearTimeout(id));
      activeTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!isStreaming || runningOutcome !== null) return;

    const interval = window.setInterval(() => {
      const template =
        STREAM_HEARTBEAT_POOL[heartbeatIdxRef.current % STREAM_HEARTBEAT_POOL.length];
      heartbeatIdxRef.current += 1;

      const entry: LogStreamEntry = {
        id: `live-${Date.now()}-${heartbeatIdxRef.current}`,
        timestamp: new Date().toTimeString().slice(0, 8),
        level: template.level,
        stage: template.stage,
        message: template.message,
      };

      setLogs((prev) => [...prev.slice(-39), entry]);
    }, 4500);

    return () => window.clearInterval(interval);
  }, [isStreaming, runningOutcome]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [logs.length, levelFilter, searchQuery]);

  const triggerSimulatedRun = useCallback(
    (outcome: 'success' | 'failure', fastMode = false) => {
      activeTimersRef.current.forEach((id) => window.clearTimeout(id));
      activeTimersRef.current = [];

      setRunningOutcome(outcome);
      setLevelFilter('all');
      if (outcome === 'success') {
        setFocusedFailureId(null);
      }

      const sequence = createBuildLogSequence(outcome, Date.now());
      const branch = outcome === 'success' ? 'main' : 'feat/token-rotation';
      const duration = outcome === 'success' ? '39s' : '14s';
      onBuildStart?.(branch);

      const stepMs = fastMode ? 90 : 240;
      sequence.forEach((entry, index) => {
        const timerId = window.setTimeout(() => {
          setLogs((prev) => [...prev.slice(-39), entry]);
          if (entry.level === 'error' && entry.stage === 'test') {
            setFocusedFailureId(entry.id);
          }
          if (index === sequence.length - 1) {
            setRunningOutcome(null);
            onBuildComplete(outcome, branch, duration);
          }
        }, index * stepMs);
        activeTimersRef.current.push(timerId);
      });
    },
    [onBuildComplete, onBuildStart]
  );

  // Triggered when Scenario 2 ("Flaky Test Failure") is clicked
  useEffect(() => {
    if (!externalFailureSignal) return;
    if (lastSignalNonceRef.current === externalFailureSignal.nonce) return;
    lastSignalNonceRef.current = externalFailureSignal.nonce;
    triggerSimulatedRun('failure', true);
  }, [externalFailureSignal, triggerSimulatedRun]);

  const counts = useMemo(() => {
    return {
      all: logs.length,
      info: logs.filter((l) => l.level === 'info').length,
      warning: logs.filter((l) => l.level === 'warning').length,
      error: logs.filter((l) => l.level === 'error').length,
    };
  }, [logs]);

  const visibleLogs = useMemo(
    () => filterLogEvents(logs, levelFilter, searchQuery),
    [logs, levelFilter, searchQuery]
  );

  const focusedFailureEntry = useMemo(
    () =>
      logs.find((l) => l.id === focusedFailureId) ??
      logs.find((l) => l.level === 'error' && l.stage === 'test') ??
      null,
    [focusedFailureId, logs]
  );

  const handleCopyStream = () => {
    const formatted = visibleLogs
      .map(
        (entry) =>
          `[${entry.timestamp}] [${entry.level.toUpperCase()}] [${entry.stage}] ${entry.message}`
      )
      .join('\n');
    navigator.clipboard?.writeText(formatted);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleCopyRootCauseFix = () => {
    navigator.clipboard?.writeText(ROOT_CAUSE_PATCH);
    setCopiedFix(true);
    window.setTimeout(() => setCopiedFix(false), 1800);
  };

  const handleDownloadLogs = () => {
    if (visibleLogs.length === 0) return;
    const jsonPayload = serializeLogsToJson(visibleLogs, {
      levelFilter,
      searchQuery,
    });
    const blob = new Blob([jsonPayload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pulsecode-logs-${levelFilter}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 1800);
  };

  const filterAndConsole = (
    <div
      id={embedded ? 'live-logs' : undefined}
      className={embedded ? 'flex flex-col gap-4' : 'max-w-5xl mx-auto space-y-4'}
    >
      {/* Log Search and Filter Bar */}
      <div
        className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] p-3.5 sm:p-4"
        aria-label="Log Search and Filter"
      >
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <label htmlFor="log-search-input" className="sr-only">
              Search live logs by keyword, stage, or timestamp
            </label>
            <Search className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="log-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search logs (cache, lint, timeout)..."
              className="w-full min-h-[44px] sm:min-h-[40px] pl-9 pr-20 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] text-slate-900 dark:text-zinc-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear log search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-md text-xs text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-zinc-800 flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <label htmlFor="log-severity-select" className="sr-only">
              Severity filter
            </label>
            <select
              id="log-severity-select"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as LogLevel | 'all')}
              className="min-h-[44px] sm:min-h-[40px] px-2.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] text-slate-900 dark:text-zinc-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">ALL ({counts.all})</option>
              <option value="info">INFO ({counts.info})</option>
              <option value="warning">WARN ({counts.warning})</option>
              <option value="error">ERROR ({counts.error})</option>
            </select>

            <span
              data-testid="log-match-count"
              className="px-2.5 py-1.5 rounded-md bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-400 font-mono text-xs font-semibold tabular-nums whitespace-nowrap shrink-0"
            >
              {visibleLogs.length} {visibleLogs.length === 1 ? 'match' : 'matches'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Split: Console + Failing Step Root-Cause Diff */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div
          className={`${
            focusedFailureEntry ? 'lg:col-span-7' : 'lg:col-span-12'
          } flex flex-col rounded-xl border border-slate-200 dark:border-zinc-800 bg-[#0D1117] text-slate-200 overflow-hidden min-w-0`}
        >
          {/* Console Toolbar */}
          <div className="p-4 sm:px-5 sm:py-4 bg-[#11161D] border-b border-zinc-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
                <Terminal className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-white">Runner Console Output</span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold whitespace-nowrap shrink-0 ${
                      isStreaming
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isStreaming ? 'bg-emerald-400' : 'bg-zinc-500'
                      }`}
                    />
                    <span>{isStreaming ? 'Live Stream' : 'Paused'}</span>
                  </span>
                </div>
                <div className="text-xs font-mono text-zinc-400 truncate">
                  cluster us-east-1a · runner-arm64-32vcpu
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => triggerSimulatedRun('success')}
                disabled={runningOutcome !== null}
                className="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                {runningOutcome === 'success' ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>Simulate Build</span>
              </button>

              <button
                type="button"
                data-testid="simulate-failure-btn"
                onClick={() => triggerSimulatedRun('failure')}
                disabled={runningOutcome !== null}
                className="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                {runningOutcome === 'failure' ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <XOctagon className="w-3.5 h-3.5" />
                )}
                <span>Simulate Failure</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadLogs}
                disabled={visibleLogs.length === 0}
                className="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-zinc-100 border border-zinc-700 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                {downloaded ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Downloaded</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5 text-blue-400" />
                    <span>Export JSON</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Severity Filter Pills & Stream Controls */}
          <div className="px-4 sm:px-5 py-3 bg-[#11161D]/70 border-b border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter logs by severity">
              {(
                [
                  { id: 'all', label: 'ALL', count: counts.all },
                  { id: 'info', label: 'INFO', count: counts.info },
                  { id: 'warning', label: 'WARN', count: counts.warning },
                  { id: 'error', label: 'ERROR', count: counts.error },
                ] as const
              ).map((tab) => {
                const active = levelFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLevelFilter(tab.id)}
                    className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-md text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums px-1.5 py-0.2 rounded ${
                        active ? 'bg-blue-500 text-white' : 'bg-[#090C10] text-zinc-400'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsStreaming((prev) => !prev)}
                className="min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                {isStreaming ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Resume</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyStream}
                className="min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Inline Dismissible Status Alert inside Console */}
          {statusAlert?.visible && onDismissAlert && (
            <div className="px-4 py-2.5 bg-[#11161D] border-b border-zinc-800">
              <InlineStatusAlert
                alert={statusAlert}
                onDismiss={onDismissAlert}
                testId="console-inline-alert"
                compact
              />
            </div>
          )}

          {/* Monospace Console Output */}
          <div
            ref={scrollContainerRef}
            data-testid="live-log-console-output"
            className={`${embedded ? 'h-[360px]' : 'h-72'} overflow-y-auto overflow-x-auto p-4 sm:p-5 font-mono text-xs space-y-1.5 bg-[#090C10]`}
          >
            {visibleLogs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-2">
                <AlertTriangle className="w-5 h-5" />
                <span>
                  {searchQuery.trim()
                    ? `No log events match "${searchQuery.trim()}" for the active severity filter.`
                    : 'No log events match the selected severity filter.'}
                </span>
              </div>
            ) : (
              visibleLogs.map((entry) => {
                const style = LEVEL_STYLES[entry.level];
                const isFocusedFailure = focusedFailureEntry?.id === entry.id;
                return (
                  <div
                    key={entry.id}
                    data-testid={isFocusedFailure ? 'focused-failure-log-row' : undefined}
                    className={`flex flex-wrap sm:flex-nowrap items-start gap-2.5 px-3 py-2 rounded-md border-l-2 transition-colors ${
                      isFocusedFailure
                        ? 'bg-rose-950/50 border-l-rose-400 ring-1 ring-rose-500/60'
                        : `bg-[#11161D]/75 ${style.rowBorder} hover:bg-[#11161D]`
                    }`}
                  >
                    <span className="text-zinc-500 tabular-nums shrink-0">
                      <HighlightedText text={entry.timestamp} query={searchQuery} />
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase shrink-0 ${style.badge}`}
                    >
                      {style.label}
                    </span>
                    <span className="text-zinc-400 shrink-0 min-w-[72px]">
                      [<HighlightedText text={entry.stage} query={searchQuery} />]
                    </span>
                    <span className="text-zinc-200 leading-relaxed break-words">
                      <HighlightedText text={entry.message} query={searchQuery} />
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Failing-Step Root-Cause & Fix Diff Inspector */}
        {focusedFailureEntry && (
          <div
            data-testid="failure-root-cause-panel"
            className="lg:col-span-5 rounded-xl border border-rose-300 dark:border-rose-800/80 bg-white dark:bg-[#11161D] p-4 sm:p-5 flex flex-col justify-between gap-4 pc-fade-enter min-w-0"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-zinc-800">
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-1">
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Failing Step Diagnosis</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-950 dark:text-white">
                    auth/token-rotation.spec.ts timed out
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 font-mono text-[11px] font-semibold text-rose-700 dark:text-rose-300 whitespace-nowrap shrink-0">
                  Exit Code 1
                </span>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] p-3.5 text-xs space-y-1.5">
                <div className="font-semibold text-slate-900 dark:text-zinc-100">
                  Root Cause: Shared Redis nonce contention on parallel shards
                </div>
                <p className="text-slate-600 dark:text-zinc-300 leading-relaxed">
                  Two integration workers shared the same ephemeral Redis token namespace and zero clock-skew tolerance, causing a 5,000ms assertion timeout under CI load.
                </p>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#0D1117] overflow-hidden">
                <div className="px-3.5 py-2 bg-[#11161D] border-b border-zinc-800 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400">
                    <Code2 className="w-3.5 h-3.5 text-blue-400" />
                    <span>Recommended Fix Diff</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyRootCauseFix}
                    className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {copiedFix ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Fix</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="p-3 font-mono text-xs overflow-x-auto space-y-0.5">
                  <div className="px-2 py-0.5 text-zinc-400 whitespace-pre">
                    {'  // tests/auth/token-rotation.spec.ts'}
                  </div>
                  <div className="px-2 py-0.5 bg-rose-500/15 text-rose-300 whitespace-pre">
                    {'- const client = createAuthClient({ clockSkewMs: 0, retries: 0 });'}
                  </div>
                  <div className="px-2 py-0.5 bg-emerald-500/15 text-emerald-300 whitespace-pre">
                    {'+ const client = createAuthClient({ clockSkewMs: 150, retries: 2, isolatedPort: true });'}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => triggerSimulatedRun('success', true)}
                className="min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Re-run Fixed Build</span>
              </button>

              {onOpenYamlAnalyzer && (
                <button
                  type="button"
                  onClick={onOpenYamlAnalyzer}
                  className="min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-900 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Inspect YAML Sharding</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return filterAndConsole;
  }

  return (
    <section
      id="live-logs"
      className="py-16 lg:py-20 bg-slate-50 dark:bg-[#0B0F14] border-t border-slate-200 dark:border-zinc-800/80 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center mb-12">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-400 mb-3">
            Real-Time Console Telemetry
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 mb-4 text-balance">
            Live log stream with instant status feedback
          </h2>
          <p className="text-base text-slate-600 dark:text-zinc-400">
            Filter runner stdout by keyword or severity and simulate build outcomes live.
          </p>
        </div>
        {filterAndConsole}
      </div>
    </section>
  );
};

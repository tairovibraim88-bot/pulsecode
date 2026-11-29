import React from 'react';
import { CheckCircle2, RefreshCw, X, XOctagon } from 'lucide-react';
import type { InlineStatusAlertState } from '../utils/statusAlert';

interface InlineStatusAlertProps {
  alert: InlineStatusAlertState | null;
  onDismiss: () => void;
  testId?: string;
  compact?: boolean;
}

export const InlineStatusAlert: React.FC<InlineStatusAlertProps> = ({
  alert,
  onDismiss,
  testId = 'inline-status-alert',
  compact = false,
}) => {
  if (!alert || !alert.visible) return null;

  const isFailure = alert.kind === 'failure';
  const isRunning = alert.kind === 'running';

  const containerTone = isFailure
    ? 'border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200'
    : isRunning
    ? 'border-blue-300 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100'
    : 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100';

  const iconTone = isFailure
    ? 'text-rose-600 dark:text-rose-400'
    : isRunning
    ? 'text-blue-700 dark:text-blue-400'
    : 'text-emerald-700 dark:text-emerald-400';

  const Icon = isFailure ? XOctagon : isRunning ? RefreshCw : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid={testId}
      className={`pc-fade-enter rounded-lg border flex justify-between gap-3 transition-colors ${
        compact ? 'items-center px-3.5 py-1.5 text-xs' : 'items-start sm:items-center px-4 py-2.5 text-xs sm:text-sm'
      } ${containerTone}`}
    >
      <div className={`flex gap-2.5 min-w-0 ${compact ? 'items-center' : 'items-start sm:items-center'}`}>
        <Icon className={`w-4 h-4 shrink-0 ${compact ? '' : 'mt-0.5 sm:mt-0'} ${iconTone} ${isRunning ? 'animate-spin' : ''}`} />
        <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="font-mono font-semibold tabular-nums">
            {alert.title}
          </span>
          {!compact && (
            <span className="text-xs opacity-85 leading-relaxed">
              {alert.detail}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss status alert"
        className="min-h-[36px] min-w-[36px] sm:min-h-[32px] sm:min-w-[32px] inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white hover:bg-white/70 dark:hover:bg-zinc-800/80 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

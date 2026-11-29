import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Clock,
  Download,
  GitMerge,
  Users,
} from 'lucide-react';
import {
  buildSquadCsvFilename,
  getCollaborationSnapshot,
  serializeSquadRowsToCsv,
  sortSquadRows,
  type SortDirection,
  type SquadKey,
  type SquadSortKey,
  type TimeframeKey,
} from '../utils/collaborationMetrics';

interface TeamCollaborationProps {
  embedded?: boolean;
}

const TIMEFRAMES: Array<{ key: TimeframeKey; label: string }> = [
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
  { key: '90d', label: '90 Days' },
];

const SQUADS: Array<{ key: SquadKey; label: string }> = [
  { key: 'all', label: 'All Squads' },
  { key: 'platform', label: 'Platform Infra' },
  { key: 'core-api', label: 'Core API' },
  { key: 'web-app', label: 'Web App' },
];

const COLUMNS: Array<{
  key: SquadSortKey;
  label: string;
  align: 'left' | 'right';
}> = [
  { key: 'squad', label: 'Squad / Team', align: 'left' },
  { key: 'prThroughput', label: 'Merged PRs', align: 'right' },
  { key: 'medianReviewTime', label: 'Review Time', align: 'right' },
  { key: 'deployFrequency', label: 'Deploy Freq', align: 'right' },
  { key: 'ciPassRate', label: 'CI Pass Rate', align: 'right' },
];

export const TeamCollaboration: React.FC<TeamCollaborationProps> = ({ embedded = false }) => {
  const [timeframe, setTimeframe] = useState<TimeframeKey>('7d');
  const [squad, setSquad] = useState<SquadKey>('all');
  const [sortKey, setSortKey] = useState<SquadSortKey>('prThroughput');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [exported, setExported] = useState(false);

  const snapshot = getCollaborationSnapshot(timeframe, squad);
  const sortedRows = useMemo(
    () => sortSquadRows(snapshot.squadRows, sortKey, sortDir),
    [snapshot.squadRows, sortKey, sortDir]
  );

  const handleSort = (column: SquadSortKey) => {
    if (sortKey === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(column);
      setSortDir(column === 'squad' || column === 'medianReviewTime' ? 'asc' : 'desc');
    }
  };

  const handleExportCsv = () => {
    if (sortedRows.length === 0) return;
    const csvContent = serializeSquadRowsToCsv(sortedRows, timeframe);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = buildSquadCsvFilename(timeframe, squad);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExported(true);
    window.setTimeout(() => setExported(false), 2000);
  };

  const innerContent = (
    <div
      id={embedded ? 'collaboration' : undefined}
      className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] p-5 sm:p-6 space-y-6 transition-colors hover:border-slate-300 dark:hover:border-zinc-700"
    >
      {/* Header & Interactive Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-1">
            <Users className="w-4 h-4" />
            <span>Team Collaboration Insights</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-50">
            Squad Productivity Summary
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#090C10] border border-slate-200 dark:border-zinc-800"
            role="group"
            aria-label="Select timeframe"
          >
            {TIMEFRAMES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTimeframe(item.key)}
                className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  timeframe === item.key
                    ? 'bg-blue-700 dark:bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#090C10] border border-slate-200 dark:border-zinc-800"
            role="group"
            aria-label="Filter by squad"
          >
            {SQUADS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setSquad(item.key)}
                className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  squad === item.key
                    ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-sm'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={sortedRows.length === 0}
            data-testid="export-squad-csv"
            className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#090C10] hover:bg-slate-50 dark:hover:bg-zinc-900 disabled:opacity-50 text-slate-800 dark:text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {exported ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>Exported CSV</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                <span>Export Report</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Top 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {snapshot.metrics.map((metric) => (
          <div
            key={metric.id}
            className="p-4 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10]"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1.5">
              {metric.label}
            </div>
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-50">
                {metric.value}
              </span>
              <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {metric.delta}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400 font-mono tabular-nums">
              vs. {metric.previousValue}
            </div>
          </div>
        ))}
      </div>

      {/* Full-Width Sortable Squad Productivity Table with Sticky Opaque First Column */}
      <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#090C10] overflow-hidden">
        <div className="overflow-x-auto w-full" data-testid="squad-table-scroll">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11161D] font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                {COLUMNS.map((col, idx) => {
                  const isSorted = sortKey === col.key;
                  const SortIcon = !isSorted
                    ? ArrowUpDown
                    : sortDir === 'asc'
                    ? ArrowUp
                    : ArrowDown;
                  const isStickyFirst = idx === 0;
                  return (
                    <th
                      key={col.key}
                      aria-sort={
                        isSorted
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                      }
                      className={`py-3.5 px-4 sm:px-6 whitespace-nowrap ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      } ${
                        isStickyFirst
                          ? 'sticky left-0 z-10 bg-slate-50 dark:bg-[#11161D] border-r border-slate-200 dark:border-zinc-800'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className={`inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-1 -mx-1 ${
                          isSorted ? 'text-blue-700 dark:text-blue-400 font-bold' : ''
                        }`}
                      >
                        <span>{col.label}</span>
                        <SortIcon className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-zinc-800/80 text-xs sm:text-sm">
              {sortedRows.map((row) => (
                <tr
                  key={row.squad}
                  className="group hover:bg-slate-50 dark:hover:bg-[#11161D] transition-colors"
                >
                  <td
                    data-testid="squad-sticky-cell"
                    className="sticky left-0 z-10 bg-white dark:bg-[#090C10] group-hover:bg-slate-50 dark:group-hover:bg-[#11161D] border-r border-slate-200 dark:border-zinc-800 py-3.5 px-4 sm:px-6 font-semibold text-slate-900 dark:text-zinc-50 whitespace-nowrap transition-colors"
                  >
                    {row.squad}
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 text-right font-mono tabular-nums text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                    {row.prThroughput}
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 text-right font-mono tabular-nums text-blue-700 dark:text-blue-400 font-semibold whitespace-nowrap">
                    {row.medianReviewTime}
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 text-right font-mono tabular-nums text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                    {row.deployFrequency}
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold whitespace-nowrap">
                    {row.ciPassRate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 sm:px-6 py-3 bg-slate-50 dark:bg-[#11161D] border-t border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400">
          <span className="flex items-center gap-1.5">
            <GitMerge className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
            <span>74% low-risk dependency PRs auto-merged</span>
          </span>
          <span className="flex items-center gap-1.5 font-mono tabular-nums">
            <Clock className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
            <span>Window: {TIMEFRAMES.find((t) => t.key === timeframe)?.label} · P95 SLA &lt; 45m</span>
          </span>
        </div>
      </div>
    </div>
  );

  if (embedded) return innerContent;

  return (
    <section
      id="collaboration"
      className="py-16 lg:py-20 bg-slate-50 dark:bg-[#0B0F14] border-t border-slate-200 dark:border-zinc-800/80 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">{innerContent}</div>
    </section>
  );
};

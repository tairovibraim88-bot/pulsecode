import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Gauge,
  Radar as RadarIcon,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  BENCHMARK_COHORTS,
  getPipelineBenchmarkReport,
  type BenchmarkAxisPoint,
  type BenchmarkBaseline,
  type BenchmarkCohortId,
} from '../utils/benchmarkMetrics';

const COHORT_IDS: BenchmarkCohortId[] = [
  'saas-growth',
  'fintech-regulated',
  'ai-ml-infra',
  'enterprise-monorepo',
];

interface CustomRadarTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: BenchmarkAxisPoint }>;
  baselineLabel: string;
  cohortLabel: string;
}

const BenchmarkRadarTooltip: React.FC<CustomRadarTooltipProps> = ({
  active,
  payload,
  baselineLabel,
  cohortLabel,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const ahead = point.gapPoints >= 0;

  return (
    <div className="rounded-lg border border-zinc-700 bg-[#090C10]/95 px-4 py-3 text-xs text-slate-100 shadow-xl min-w-[230px]">
      <div className="flex items-center justify-between gap-3 pb-2 mb-2 border-b border-zinc-800">
        <span className="font-bold text-white">{point.metric}</span>
        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
          {point.directionHint}
        </span>
      </div>
      <div className="space-y-1.5 font-mono">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-blue-300">
            <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
            <span>Your Workspace</span>
          </span>
          <span className="font-semibold text-white tabular-nums">
            {point.teamRaw}{' '}
            <span className="text-blue-400">({point.teamScore}/100)</span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-amber-300">
            <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
            <span>{cohortLabel}</span>
          </span>
          <span className="font-semibold text-zinc-200 tabular-nums">
            {point.cohortRaw}{' '}
            <span className="text-amber-300">({point.cohortScore}/100)</span>
          </span>
        </div>
      </div>
      <div className="mt-2 pt-2 border-t border-zinc-800 flex items-center justify-between text-[11px] font-mono">
        <span className="text-zinc-400">{baselineLabel}</span>
        <span className={ahead ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
          {ahead ? `+${point.gapPoints} pts ahead` : `${point.gapPoints} pts gap`}
        </span>
      </div>
    </div>
  );
};

interface PipelineBenchmarkRadarProps {
  embedded?: boolean;
  onOpenAnalyzer?: () => void;
  appliedFixCount?: number;
  cacheFixApplied?: boolean;
}

export const PipelineBenchmarkRadar: React.FC<PipelineBenchmarkRadarProps> = ({
  embedded = false,
  onOpenAnalyzer,
  appliedFixCount = 0,
  cacheFixApplied = false,
}) => {
  const [cohortId, setCohortId] = useState<BenchmarkCohortId>('saas-growth');
  const [baseline, setBaseline] = useState<BenchmarkBaseline>('p50');

  const report = useMemo(
    () =>
      getPipelineBenchmarkReport(cohortId, baseline, {
        appliedFixCount,
        cacheFixApplied,
      }),
    [appliedFixCount, baseline, cacheFixApplied, cohortId]
  );

  const radarCard = (
    <div
      id={embedded ? 'benchmarking' : undefined}
      className="h-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] p-4 sm:p-6 flex flex-col justify-between gap-5 transition-colors hover:border-slate-300 dark:hover:border-zinc-700"
    >
      {/* Top Bar when Embedded */}
      {embedded && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-zinc-800">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-1">
              <RadarIcon className="w-4 h-4" />
              <span>Industry Cohort Radar</span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-50">
              6-Axis Pipeline Benchmarking
            </h3>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#090C10] border border-slate-200 dark:border-zinc-800"
            role="group"
            aria-label="Comparison baseline percentile"
          >
            <button
              type="button"
              aria-pressed={baseline === 'p50'}
              onClick={() => setBaseline('p50')}
              className={`min-h-[38px] sm:min-h-0 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                baseline === 'p50'
                  ? 'bg-blue-700 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              P50 Median
            </button>
            <button
              type="button"
              aria-pressed={baseline === 'p90'}
              onClick={() => setBaseline('p90')}
              className={`min-h-[38px] sm:min-h-0 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                baseline === 'p90'
                  ? 'bg-blue-700 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              P90 Elite
            </button>
          </div>
        </div>
      )}

      {/* Compact Cohort Switcher inside Embedded */}
      {embedded && (
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Industry cohort selector">
          {COHORT_IDS.map((id) => {
            const cohort = BENCHMARK_COHORTS[id];
            const active = cohortId === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setCohortId(id)}
                className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                  active
                    ? 'border-blue-700 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-500/10 text-slate-900 dark:text-zinc-50 font-semibold'
                    : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] text-slate-600 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-zinc-700'
                }`}
              >
                <div className="truncate font-bold">{cohort.label}</div>
                <div className="text-[11px] font-mono tabular-nums text-blue-700 dark:text-blue-400 truncate">
                  {cohort.sampleSize}
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className={`grid grid-cols-1 ${embedded ? 'gap-5' : 'lg:grid-cols-12 gap-8 items-center'}`}>
        {/* Radar Chart + Composite Score */}
        <div className={`${embedded ? '' : 'lg:col-span-7'} space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-zinc-800">
            <div>
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                <Gauge className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>Normalized 0–100 Index · {report.cohort.label}</span>
              </div>
              <div className="flex items-baseline gap-3 mt-1">
                <span
                  data-testid="benchmark-composite-score"
                  className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-zinc-50 tabular-nums"
                >
                  {report.teamCompositeScore}
                  <span className="text-sm font-normal text-slate-400 dark:text-zinc-500"> / 100</span>
                </span>
                <span
                  className={`text-xs font-mono font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                    report.compositeDelta >= 0
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                      : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {report.compositeDelta >= 0
                    ? `+${report.compositeDelta} pts vs ${baseline.toUpperCase()}`
                    : `${report.compositeDelta} pts vs ${baseline.toUpperCase()}`}
                </span>
                {report.appliedOptimizationCount > 0 && (
                  <span
                    data-testid="benchmark-live-boost-badge"
                    className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300 tabular-nums"
                  >
                    Live +{report.appliedOptimizationCount} YAML {report.appliedOptimizationCount === 1 ? 'fix' : 'fixes'}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-zinc-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-700 dark:bg-blue-500 inline-block" />
                <span>You</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-zinc-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-400/50 border border-slate-500 border-dashed inline-block" />
                <span>{report.baselineLabel}</span>
              </span>
            </div>
          </div>

          <div
            id="benchmark-radar-chart"
            className={`min-w-0 ${embedded ? 'h-[295px]' : 'h-[320px] sm:h-[360px]'}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                cx="50%"
                cy="50%"
                outerRadius="72%"
                margin={{ top: 16, right: 38, bottom: 16, left: 38 }}
                data={report.axes}
              >
                <PolarGrid stroke="#94a3b8" strokeOpacity={0.28} />
                <PolarAngleAxis
                  dataKey="shortLabel"
                  tickLine={false}
                  tick={(props: { x?: string | number; y?: string | number; payload?: { value?: string }; textAnchor?: string }) => (
                    <text
                      x={props.x}
                      y={props.y}
                      textAnchor={(props.textAnchor as 'start' | 'middle' | 'end' | 'inherit') || 'middle'}
                      dominantBaseline="central"
                      className="fill-slate-600 dark:fill-zinc-300 text-[11px] font-semibold"
                    >
                      {props.payload?.value}
                    </text>
                  )}
                />
                <PolarRadiusAxis
                  angle={60}
                  domain={[0, 100]}
                  tickCount={5}
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  axisLine={false}
                />
                <Radar
                  name={report.baselineLabel}
                  dataKey="cohortScore"
                  stroke="#64748b"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fill="#94a3b8"
                  fillOpacity={0.14}
                  isAnimationActive={false}
                />
                <Radar
                  name="Your Workspace"
                  dataKey="teamScore"
                  stroke="#1d4ed8"
                  strokeWidth={2.5}
                  fill="#2563eb"
                  fillOpacity={0.22}
                  isAnimationActive={false}
                />
                <Tooltip
                  content={
                    <BenchmarkRadarTooltip
                      baselineLabel={report.baselineLabel}
                      cohortLabel={report.cohort.label}
                    />
                  }
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Bottleneck Callouts */}
        <div className={`${embedded ? '' : 'lg:col-span-5'} space-y-3`}>
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              <span>Top Bottleneck Callouts</span>
            </h4>
            <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">
              {baseline.toUpperCase()} delta
            </span>
          </div>

          <div className="space-y-2.5" data-testid="benchmark-bottleneck-list">
            {report.topBottlenecks.map((callout, idx) => {
              const badgeStyle =
                callout.severity === 'critical'
                  ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                  : callout.severity === 'moderate'
                  ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                  : 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300';

              return (
                <div
                  key={callout.axisKey}
                  className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-mono text-[11px] font-bold flex items-center justify-center tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-50">
                        {callout.metric}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-semibold uppercase tabular-nums ${badgeStyle}`}
                    >
                      {callout.severity} · {callout.teamScore}/100
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-600 dark:text-zinc-300 tabular-nums">
                    <span>
                      Now: <strong className="text-slate-900 dark:text-zinc-50">{callout.teamRaw}</strong>
                    </span>
                    <span>
                      {baseline.toUpperCase()}: <strong className="text-slate-700 dark:text-zinc-300">{callout.cohortRaw}</strong>
                    </span>
                    <span className={callout.gapPoints < 0 ? 'text-rose-700 dark:text-rose-400 font-semibold' : 'text-emerald-700 dark:text-emerald-400 font-semibold'}>
                      {callout.gapPoints >= 0 ? `+${callout.gapPoints} pts` : `${callout.gapPoints} pts`}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-zinc-400 leading-snug">
                    {callout.recommendation}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-200 dark:border-zinc-800">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
              <TrendingUp className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
              <span>Recalculates per cohort</span>
            </div>
            {onOpenAnalyzer ? (
              <button
                type="button"
                onClick={onOpenAnalyzer}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>Fix in YAML Analyzer</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <a
                href="#analyzer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>Fix in YAML Analyzer</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return radarCard;
  }

  return (
    <section
      id="benchmarking"
      className="py-16 lg:py-20 bg-slate-50 dark:bg-[#0B0F14] border-y border-slate-200 dark:border-zinc-800/80 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-400 mb-3">
              <RadarIcon className="w-4 h-4" />
              <span>CI Pipeline Performance Benchmarking</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 mb-3 text-balance">
              Benchmark delivery speed against your industry cohort
            </h2>
            <p className="text-base text-slate-600 dark:text-zinc-400 leading-relaxed">
              Normalized 0–100 telemetry across six DORA and runner axes with ranked bottleneck fixes.
            </p>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#11161D] border border-slate-200 dark:border-zinc-800 shrink-0"
            role="group"
            aria-label="Comparison baseline percentile"
          >
            <button
              type="button"
              aria-pressed={baseline === 'p50'}
              onClick={() => setBaseline('p50')}
              className={`min-h-[38px] sm:min-h-0 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                baseline === 'p50'
                  ? 'bg-blue-700 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Industry Median (P50)
            </button>
            <button
              type="button"
              aria-pressed={baseline === 'p90'}
              onClick={() => setBaseline('p90')}
              className={`min-h-[38px] sm:min-h-0 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                baseline === 'p90'
                  ? 'bg-blue-700 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Top 10% Elite (P90)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8" role="group" aria-label="Industry cohort selector">
          {COHORT_IDS.map((id) => {
            const cohort = BENCHMARK_COHORTS[id];
            const active = cohortId === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setCohortId(id)}
                className={`text-left p-4 rounded-xl border transition-colors ${
                  active
                    ? 'border-blue-700 dark:border-blue-500 bg-white dark:bg-[#11161D] ring-1 ring-blue-600/30'
                    : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D]/60 hover:border-slate-300 dark:hover:border-zinc-700'
                }`}
              >
                <div className="flex flex-col gap-0.5 mb-1.5">
                  <span className="text-sm font-bold text-slate-900 dark:text-zinc-50">{cohort.label}</span>
                  <span className="text-[11px] font-mono text-blue-700 dark:text-blue-400">{cohort.sampleSize}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-2">{cohort.description}</p>
              </button>
            );
          })}
        </div>

        {radarCard}
      </div>
    </section>
  );
};

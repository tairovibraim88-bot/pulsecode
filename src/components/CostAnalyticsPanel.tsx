import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DollarSign, TrendingDown } from 'lucide-react';
import {
  calculateComputeCostEstimate,
  type BillingPlanTier,
} from '../utils/telemetry';

interface CostAnalyticsPanelProps {
  avgCpu?: number;
  avgMemory?: number;
}

function useAnimatedNumber(target: number, durationMs = 220): number {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const startValue = currentRef.current;
    if (Math.abs(target - startValue) < 0.01) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = startValue + (target - startValue) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}

export const CostAnalyticsPanel: React.FC<CostAnalyticsPanelProps> = ({
  avgCpu = 69,
  avgMemory = 67,
}) => {
  const [billingPlan, setBillingPlan] = useState<BillingPlanTier>('pro');
  const [monthlyBuilds, setMonthlyBuilds] = useState(2400);
  const [avgMinutesPerBuild, setAvgMinutesPerBuild] = useState(3.5);

  const costEstimate = useMemo(
    () =>
      calculateComputeCostEstimate({
        plan: billingPlan,
        monthlyBuilds,
        avgMinutesPerBuild,
        cpuUtilizationPercent: avgCpu,
        memoryUtilizationPercent: avgMemory,
      }),
    [billingPlan, monthlyBuilds, avgMinutesPerBuild, avgCpu, avgMemory]
  );

  const animatedTotal = useAnimatedNumber(costEstimate.estimatedMonthlyTotalUsd);
  const animatedSavings = useAnimatedNumber(costEstimate.efficiencySavingsUsd);
  const animatedVolume = useAnimatedNumber(costEstimate.totalComputeMinutes);

  return (
    <section
      id="cost-analytics"
      className="py-16 lg:py-24 bg-white dark:bg-[#090C10] border-b border-slate-200 dark:border-zinc-800 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400 mb-2">
            <DollarSign className="w-4 h-4" />
            <span>Cost &amp; ROI Calculator</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white mb-3 text-balance">
            Model monthly CI compute spend and cache savings
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-300 font-mono tabular-nums">
            Projected from build frequency, average duration, and cluster utilization ({avgCpu}% CPU · {avgMemory}% Memory).
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-[#11161D] p-5 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            {/* Left (5 cols): Hobby/Pro/Enterprise Tabs + Range Sliders */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div
                className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-zinc-950 border border-slate-300/70 dark:border-zinc-800"
                role="group"
                aria-label="Billing plan projection toggle"
              >
                {(
                  [
                    { id: 'hobby', label: 'Hobby' },
                    { id: 'pro', label: 'Pro' },
                    { id: 'enterprise', label: 'Enterprise' },
                  ] as const
                ).map((tier) => {
                  const active = billingPlan === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setBillingPlan(tier.id)}
                      className={`min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-md text-xs font-semibold transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        active
                          ? 'bg-blue-700 dark:bg-blue-600 text-white shadow-xs'
                          : 'text-slate-700 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white'
                      }`}
                    >
                      {tier.label}
                    </button>
                  );
                })}
              </div>

              <div className="p-5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0D1117]">
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="monthly-builds-range"
                    className="text-xs font-semibold text-slate-800 dark:text-zinc-200"
                  >
                    Monthly Build Frequency
                  </label>
                  <span className="text-sm font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                    {monthlyBuilds.toLocaleString()} builds/mo
                  </span>
                </div>
                <div className="min-h-[44px] flex items-center">
                  <input
                    id="monthly-builds-range"
                    type="range"
                    min={200}
                    max={8000}
                    step={200}
                    value={monthlyBuilds}
                    onChange={(e) => setMonthlyBuilds(Number(e.target.value))}
                    className="w-full h-2 accent-blue-700 dark:accent-blue-500 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                  />
                </div>
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                  <span>200</span>
                  <span>4,000</span>
                  <span>8,000</span>
                </div>
              </div>

              <div className="p-5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0D1117]">
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="avg-duration-range"
                    className="text-xs font-semibold text-slate-800 dark:text-zinc-200"
                  >
                    Avg Duration per Build
                  </label>
                  <span className="text-sm font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                    {avgMinutesPerBuild.toFixed(1)} min
                  </span>
                </div>
                <div className="min-h-[44px] flex items-center">
                  <input
                    id="avg-duration-range"
                    type="range"
                    min={1}
                    max={12}
                    step={0.5}
                    value={avgMinutesPerBuild}
                    onChange={(e) => setAvgMinutesPerBuild(Number(e.target.value))}
                    className="w-full h-2 accent-blue-700 dark:accent-blue-500 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                  />
                </div>
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                  <span>1.0m</span>
                  <span>6.5m</span>
                  <span>12.0m</span>
                </div>
              </div>
            </div>

            {/* Right (7 cols): Live Tabular Ledger Output */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 sm:p-6 rounded-lg border-2 border-blue-700 dark:border-blue-500/80 bg-white dark:bg-[#0D1117] flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-2">
                    {costEstimate.planLabel} Projected Total
                  </div>
                  <div
                    data-testid="projected-monthly-cost"
                    className="text-3xl sm:text-4xl font-bold font-mono text-slate-950 dark:text-white tabular-nums"
                  >
                    ${animatedTotal.toFixed(2)}
                    <span className="text-xs font-normal text-slate-500 dark:text-zinc-400"> / mo</span>
                  </div>
                </div>
                <div className="text-xs text-slate-600 dark:text-zinc-300 mt-4 pt-3 border-t border-slate-200 dark:border-zinc-800 font-mono tabular-nums">
                  Base ${costEstimate.baseSubscriptionUsd} + Compute ${costEstimate.computeOverageUsd.toFixed(2)}
                </div>
              </div>

              <div className="p-5 sm:p-6 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0D1117] flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-2">
                    Compute Volume &amp; Unit Cost
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono text-slate-950 dark:text-white tabular-nums">
                    {Math.round(animatedVolume).toLocaleString()} min
                  </div>
                </div>
                <div className="text-xs text-slate-600 dark:text-zinc-300 mt-4 pt-3 border-t border-slate-200 dark:border-zinc-800 font-mono tabular-nums">
                  ${costEstimate.costPerBuildUsd.toFixed(3)}/build ·{' '}
                  {costEstimate.includedMinutes === null
                    ? 'Unlimited base pool'
                    : `${costEstimate.billableOverageMinutes.toLocaleString()} overage min`}
                </div>
              </div>

              <div className="sm:col-span-2 p-4 sm:p-5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0D1117] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-zinc-300 font-mono tabular-nums">
                  <TrendingDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    vs. uncached 2-vCPU CI (${costEstimate.legacyRunnerCostUsd.toFixed(2)}/mo):
                  </span>
                </div>
                <span className="px-3.5 py-1.5 rounded-md bg-emerald-700 dark:bg-emerald-600 text-white font-mono text-xs font-bold tabular-nums">
                  Save ${animatedSavings.toFixed(2)}/mo
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

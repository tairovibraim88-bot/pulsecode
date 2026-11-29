import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  GitBranch,
  Play,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import type { InlineStatusAlertState } from '../utils/statusAlert';
import { computeStageLatencyBars } from '../utils/workflowAnalyzer';
import { InlineStatusAlert } from './InlineStatusAlert';

interface HeroProps {
  onOpenAuth: (mode: 'signup' | 'demo' | 'signin') => void;
  onBuildStart?: (branch: string) => void;
  onBuildComplete?: (outcome: 'success' | 'failure', branch: string, duration: string) => void;
  onOpenSandbox?: () => void;
  onTryInteractiveFix?: () => void;
  onViewBenchmarks?: () => void;
  statusAlert?: InlineStatusAlertState | null;
  onDismissAlert?: () => void;
}

const SAMPLE_PIPELINE_STEPS = [
  { id: 1, name: 'Dependency Cache', baselineSeconds: 18.4, optimizedSeconds: 3.2 },
  { id: 2, name: 'Parallel Build', baselineSeconds: 46.2, optimizedSeconds: 14.1 },
  { id: 3, name: 'Sharded E2E Tests', baselineSeconds: 52.0, optimizedSeconds: 18.6 },
  { id: 4, name: 'SBOM & Security', baselineSeconds: 14.4, optimizedSeconds: 6.1 },
];

const HERO_TRUST_METRICS = [
  { value: '99.99%', label: 'Uptime SLA' },
  { value: '-80%', label: 'Max Build Cut' },
  { value: 'SOC2 Type II', label: 'Audited Security' },
];

const RUNNER_COMPARISON_ITEMS = [
  {
    index: '01',
    title: 'Keep Your Existing YAML',
    description: 'Zero migration headache; works alongside GitHub Actions and GitLab CI.',
  },
  {
    index: '02',
    title: 'Automatic Bottleneck Fixes',
    description:
      'Detects missing caches, slow fetch-depth: 0 clones, and sequential job bottlenecks.',
  },
  {
    index: '03',
    title: 'Up to 5x Faster Cold Starts',
    description: 'NVMe-backed ephemeral runners with sub-second remote cache hydration.',
  },
];

export const Hero: React.FC<HeroProps> = ({
  onOpenAuth,
  onBuildStart,
  onBuildComplete,
  onOpenSandbox,
  onTryInteractiveFix,
  onViewBenchmarks,
  statusAlert,
  onDismissAlert,
}) => {
  const [pipelineStatus, setPipelineStatus] = useState<'idle' | 'running' | 'success'>('success');
  const [selectedStep, setSelectedStep] = useState(2);
  const [yamlOptimized, setYamlOptimized] = useState(true);
  const [buildDuration, setBuildDuration] = useState('42s');
  const [copied, setCopied] = useState(false);

  const latencyBars = useMemo(
    () =>
      computeStageLatencyBars(
        SAMPLE_PIPELINE_STEPS.map((step) => ({
          id: String(step.id),
          label: step.name,
          baselineSeconds: step.baselineSeconds,
          optimizedSeconds: step.optimizedSeconds,
        }))
      ),
    []
  );

  const runSimulation = () => {
    setPipelineStatus('running');
    onBuildStart?.('main');
    window.setTimeout(() => {
      const nextDuration = yamlOptimized
        ? `${Math.floor(Math.random() * 8) + 38}s`
        : `${Math.floor(Math.random() * 14) + 124}s`;
      setPipelineStatus('success');
      setBuildDuration(nextDuration);
      onBuildComplete?.('success', 'main', nextDuration);
    }, 900);
  };

  const handleToggleOptimization = () => {
    const next = !yamlOptimized;
    setYamlOptimized(next);
    setBuildDuration(next ? '42s' : '131s');
  };

  const handleCopyStage = () => {
    const step = SAMPLE_PIPELINE_STEPS[selectedStep - 1];
    const duration = yamlOptimized ? `${step.optimizedSeconds}s` : `${step.baselineSeconds}s`;
    navigator.clipboard?.writeText(`Stage 0${selectedStep}: ${step.name} completed in ${duration}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const activeStage = SAMPLE_PIPELINE_STEPS[selectedStep - 1];

  return (
    <section className="pt-10 pb-14 lg:pt-16 lg:pb-20 bg-white dark:bg-[#090C10] border-b border-slate-200 dark:border-zinc-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-12 items-start">
          {/* Left 5 Cols: Unmistakable Core Promise, CTAs & Proof Metrics */}
          <div className="lg:col-span-5 text-left space-y-6 lg:pt-2">
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
              ZERO-CONFIG CI/CD ACCELERATION
            </p>

            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] xl:text-[3rem] font-bold tracking-tight text-slate-950 dark:text-white leading-[1.1] text-balance">
              Cut slow CI/CD builds by up to 80% without rewriting your pipelines.
            </h1>

            <p className="text-base text-slate-600 dark:text-zinc-300 leading-relaxed max-w-xl">
              PulseCode drops into your existing GitHub Actions or GitLab CI in 60 seconds—automatically caching heavy dependencies, parallelizing sequential jobs, and routing builds to faster ephemeral runners.
            </p>

            {/* Primary & Secondary CTAs + Free Trial Access */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <button
                type="button"
                data-testid="hero-try-interactive-fix"
                onClick={() => (onTryInteractiveFix ? onTryInteractiveFix() : onOpenSandbox?.())}
                className="min-h-[44px] px-5 py-3 rounded-lg bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold text-sm transition-colors duration-150 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#090C10]"
              >
                <span>Try the 464s → 68s Interactive Fix</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                data-testid="hero-view-benchmarks"
                onClick={() => (onViewBenchmarks ? onViewBenchmarks() : onOpenSandbox?.())}
                className="min-h-[44px] px-5 py-3 rounded-lg bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-300 dark:border-zinc-700 font-semibold text-sm transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                View Benchmarks
              </button>

              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="min-h-[44px] px-2.5 py-2 rounded-lg text-sm font-semibold text-slate-700 dark:text-zinc-300 hover:text-blue-700 dark:hover:text-blue-400 hover:underline inline-flex items-center justify-center sm:justify-start gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span>Start Free Trial</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quantified Proof Strip */}
            <div className="pt-5 border-t border-slate-200 dark:border-zinc-800 grid grid-cols-3 gap-3 sm:gap-5">
              {HERO_TRUST_METRICS.map((metric) => (
                <div key={metric.label} className="min-w-0">
                  <div className="text-[13px] sm:text-lg font-bold font-mono tabular-nums text-slate-950 dark:text-white whitespace-nowrap">
                    {metric.value}
                  </div>
                  <div className="text-[11px] sm:text-xs font-medium text-slate-600 dark:text-zinc-400 flex items-center gap-1 mt-0.5">
                    {metric.value === 'SOC2 Type II' && (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate">{metric.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right 7 Cols: Crisp Technical Interactive Pipeline Execution Trace */}
          <div className="lg:col-span-7 min-w-0">
            <div
              id="preview"
              className="rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#11161D] overflow-hidden shadow-sm transition-colors"
            >
              {/* Card Top Toolbar */}
              <div className="px-4 sm:px-5 py-3.5 bg-slate-50 dark:bg-[#0D1117] border-b border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-700 dark:text-zinc-300">
                  <GitBranch className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                  <span className="font-semibold text-slate-950 dark:text-white">main</span>
                  <span className="text-slate-400 dark:text-zinc-500">@</span>
                  <span className="tabular-nums">8f92c3a</span>
                  <span className="hidden sm:inline text-slate-300 dark:text-zinc-700" aria-hidden="true">·</span>
                  <span className="hidden sm:inline text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    {pipelineStatus === 'running' ? 'Running' : 'Ready'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="hero-yaml-toggle"
                    onClick={handleToggleOptimization}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg font-mono text-xs font-semibold transition-colors duration-150 inline-flex items-center gap-1.5 whitespace-nowrap border ${
                      yamlOptimized
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/70'
                        : 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700/70'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>{yamlOptimized ? 'YAML Optimized (-68%)' : 'Baseline YAML (Slow)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={runSimulation}
                    disabled={pipelineStatus === 'running'}
                    className="min-h-[38px] px-3.5 py-1.5 bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    {pipelineStatus === 'running' ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )}
                    <span>{pipelineStatus === 'running' ? 'Running...' : 'Rerun Build'}</span>
                  </button>

                  {onOpenSandbox && (
                    <button
                      type="button"
                      data-testid="preview-open-sandbox"
                      onClick={onOpenSandbox}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-slate-400 dark:hover:border-zinc-500 text-slate-800 dark:text-zinc-100 text-xs font-semibold inline-flex items-center gap-1 transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      <span>Open Sandbox</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Execution Progress Bar */}
              <div className="h-1 w-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ease-out ${
                    yamlOptimized ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-amber-600 dark:bg-amber-500'
                  }`}
                  style={{ width: pipelineStatus === 'running' ? '76%' : '100%' }}
                />
              </div>

              {/* Inline Dismissible Status Alert */}
              {statusAlert?.visible && onDismissAlert && (
                <div className="px-4 sm:px-5 pt-4">
                  <InlineStatusAlert
                    alert={statusAlert}
                    onDismiss={onDismissAlert}
                    testId="hero-inline-alert"
                    compact
                  />
                </div>
              )}

              {/* Metrics Strip */}
              <div className="px-4 sm:px-5 py-4 grid grid-cols-3 gap-3 sm:gap-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-[#0D1117]/70">
                <div>
                  <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-400">Build Duration</div>
                  <div
                    data-testid="hero-build-duration"
                    className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white"
                  >
                    {buildDuration}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-400">Edge Cache Hit</div>
                  <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {yamlOptimized ? '98.4%' : '14.2%'}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-400">Runner Pool</div>
                  <div className="text-xs sm:text-base font-bold font-mono tabular-nums text-slate-950 dark:text-white mt-1.5 sm:mt-1 whitespace-nowrap">
                    32 vCPU ARM64
                  </div>
                </div>
              </div>

              {/* Step-by-Step Latency Bars & Stage Selector */}
              <div className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SAMPLE_PIPELINE_STEPS.map((step, idx) => {
                    const isSelected = selectedStep === step.id;
                    const bar = latencyBars[idx];
                    const activeSeconds = yamlOptimized
                      ? step.optimizedSeconds
                      : step.baselineSeconds;
                    const activeBarPct = yamlOptimized
                      ? bar.optimizedWidthPct
                      : bar.baselineWidthPct;

                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => setSelectedStep(step.id)}
                        className={`text-left p-3.5 rounded-lg border transition-colors duration-150 ${
                          isSelected
                            ? 'border-blue-700 dark:border-blue-500 bg-blue-50/60 dark:bg-blue-950/30 ring-1 ring-blue-700/20 dark:ring-blue-500/30'
                            : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0D1117] hover:border-slate-400 dark:hover:border-zinc-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono mb-1.5">
                          <span className="text-slate-500 dark:text-zinc-400">0{step.id}</span>
                          <span
                            className={`font-semibold tabular-nums ${
                              yamlOptimized
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {activeSeconds.toFixed(1)}s
                          </span>
                        </div>
                        <div className="text-xs font-bold text-slate-950 dark:text-white leading-snug mb-2">
                          {step.name}
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ease-out ${
                              yamlOptimized
                                ? 'bg-blue-700 dark:bg-blue-500'
                                : 'bg-amber-600 dark:bg-amber-500'
                            }`}
                            style={{ width: `${Math.max(8, activeBarPct)}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* YAML Before/After Diff & Stage Output */}
                <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-950 p-4 font-mono text-xs text-zinc-200">
                  <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-zinc-800 text-zinc-400">
                    <span className="flex items-center gap-2 truncate">
                      <Terminal className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span className="truncate font-semibold text-white">
                        Stage 0{selectedStep}: {activeStage.name}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyStage}
                      aria-label={`Copy Stage 0${selectedStep} ${activeStage.name} snippet`}
                      className="px-2.5 py-1 rounded-md border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 inline-flex items-center gap-1 text-[11px] shrink-0 transition-colors"
                    >
                      {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="space-y-1 text-[11px] sm:text-xs leading-relaxed overflow-x-auto">
                    {yamlOptimized ? (
                      <>
                        <div className="text-emerald-400 whitespace-nowrap">
                          + uses: pulsecode/cache@v3 · shards: 8 · runs-on: pulse-arm64-32x
                        </div>
                        <div className="text-zinc-300">
                          PulseCache hydrated 342 workspace artifacts in 1.8s · stage finished in{' '}
                          <span className="text-white font-semibold tabular-nums">
                            {activeStage.optimizedSeconds}s
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-rose-400 whitespace-nowrap">
                          - runs-on: ubuntu-latest · npm install (uncached) · --workers=1
                        </div>
                        <div className="text-zinc-300">
                          Cold cache &amp; serial runner added bottleneck latency · stage took{' '}
                          <span className="text-amber-400 font-semibold tabular-nums">
                            {activeStage.baselineSeconds}s
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Compact 3-Column Comparison Strip */}
        <div
          data-testid="hero-runner-comparison"
          className="mt-10 pt-8 border-t border-slate-200 dark:border-zinc-800"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <h2 className="text-sm font-bold tracking-tight text-slate-950 dark:text-white">
              Why switch from default runners?
            </h2>
            <span className="text-xs font-mono text-slate-600 dark:text-zinc-400">
              Drop-in GitHub Actions &amp; GitLab CI compatibility
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {RUNNER_COMPARISON_ITEMS.map((item) => (
              <div
                key={item.index}
                className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-[#11161D] p-4 sm:p-5 flex flex-col gap-1.5 transition-colors hover:border-slate-300 dark:hover:border-zinc-700"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                    {item.index}.
                  </span>
                  <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                    {item.title}
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart2,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileCode2,
  RefreshCw,
  SlidersHorizontal,
  Terminal,
  Zap,
} from 'lucide-react';
import {
  PIPELINE_PRESETS,
  analyzeWorkflowConfig,
  computeStageLatencyBars,
  estimatePerRunCostUsd,
  type BottleneckAnalysisResult,
} from '../utils/workflowAnalyzer';
import { triggerBottleneckPdfDownload } from '../utils/pdfReport';

export interface AnalyzerOptimizationState {
  appliedCount: number;
  totalFindings: number;
  cacheFixApplied: boolean;
  currentDurationSeconds: number;
  baselineDurationSeconds: number;
  monthlySavedUsd: number;
}

interface BottleneckAnalyzerProps {
  embedded?: boolean;
  externalPresetSignal?: {
    presetId: string;
    nonce: number;
    highlightCache?: boolean;
    action?: 'inspect' | 'apply-fix' | 'reset';
  } | null;
  onOptimizationChange?: (state: AnalyzerOptimizationState) => void;
  onCacheFixTriggered?: () => void;
}

export const BottleneckAnalyzer: React.FC<BottleneckAnalyzerProps> = ({
  embedded = false,
  externalPresetSignal = null,
  onOptimizationChange,
  onCacheFixTriggered,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState(PIPELINE_PRESETS[0].id);
  const [workflowText, setWorkflowText] = useState(PIPELINE_PRESETS[0].yaml);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<BottleneckAnalysisResult>(() =>
    analyzeWorkflowConfig(PIPELINE_PRESETS[0].yaml)
  );
  const [appliedFixIds, setAppliedFixIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedFullYaml, setCopiedFullYaml] = useState(false);
  const [showOptimizedYaml, setShowOptimizedYaml] = useState(false);
  const [highlightCacheCard, setHighlightCacheCard] = useState(false);
  const [reportDownloaded, setReportDownloaded] = useState(false);
  const [mobileLatencyExpanded, setMobileLatencyExpanded] = useState(false);

  // Sync external Guided Tour triggers (Step 1 inspect, Step 2 apply-fix, Reset)
  useEffect(() => {
    if (!externalPresetSignal) return;
    const preset =
      PIPELINE_PRESETS.find((p) => p.id === externalPresetSignal.presetId) ?? PIPELINE_PRESETS[0];
    const nextAnalysis = analyzeWorkflowConfig(preset.yaml);
    setSelectedPresetId(preset.id);
    setWorkflowText(preset.yaml);
    setErrorMsg(null);
    setAnalysis(nextAnalysis);

    if (externalPresetSignal.action === 'apply-fix') {
      setAppliedFixIds(nextAnalysis.findings.map((f) => f.id));
      setShowOptimizedYaml(true);
      setHighlightCacheCard(false);
    } else if (externalPresetSignal.action === 'reset') {
      setAppliedFixIds([]);
      setShowOptimizedYaml(false);
      setHighlightCacheCard(false);
    } else {
      setAppliedFixIds([]);
      setShowOptimizedYaml(false);
      setHighlightCacheCard(Boolean(externalPresetSignal.highlightCache));
    }
  }, [externalPresetSignal]);

  const savedFromApplied = useMemo(
    () =>
      analysis.findings
        .filter((f) => appliedFixIds.includes(f.id))
        .reduce((sum, f) => sum + f.timeWastedSeconds, 0),
    [analysis.findings, appliedFixIds]
  );

  const currentEstimatedDuration =
    appliedFixIds.length > 0
      ? Math.max(
          analysis.optimizedDurationSeconds,
          analysis.baselineDurationSeconds - savedFromApplied
        )
      : analysis.baselineDurationSeconds;

  const currentMonthlySavedUsd = useMemo(() => {
    if (appliedFixIds.length === 0) return analysis.monthlyCostSavedUsd;
    const ratio =
      analysis.timeSavedSeconds > 0
        ? Math.min(1, savedFromApplied / analysis.timeSavedSeconds)
        : 1;
    return Math.round(analysis.monthlyCostSavedUsd * ratio * 100) / 100;
  }, [
    analysis.monthlyCostSavedUsd,
    analysis.timeSavedSeconds,
    appliedFixIds.length,
    savedFromApplied,
  ]);

  const cacheFixApplied = appliedFixIds.includes('uncached-deps');

  useEffect(() => {
    onOptimizationChange?.({
      appliedCount: appliedFixIds.length,
      totalFindings: analysis.findings.length,
      cacheFixApplied,
      currentDurationSeconds: currentEstimatedDuration,
      baselineDurationSeconds: analysis.baselineDurationSeconds,
      monthlySavedUsd: appliedFixIds.length > 0 ? currentMonthlySavedUsd : 0,
    });
  }, [
    analysis.baselineDurationSeconds,
    analysis.findings.length,
    appliedFixIds.length,
    cacheFixApplied,
    currentEstimatedDuration,
    currentMonthlySavedUsd,
    onOptimizationChange,
  ]);

  const handleDownloadReport = () => {
    triggerBottleneckPdfDownload(analysis, { appliedFixIds });
    setReportDownloaded(true);
    window.setTimeout(() => setReportDownloaded(false), 2400);
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = PIPELINE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setWorkflowText(preset.yaml);
    setErrorMsg(null);
    setAppliedFixIds([]);
    setHighlightCacheCard(false);
    setAnalysis(analyzeWorkflowConfig(preset.yaml));
  };

  const handleRunAnalysis = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!workflowText.trim()) {
      setErrorMsg('Please paste a CI workflow YAML or select a preset before running analysis.');
      return;
    }

    setIsAnalyzing(true);
    setAppliedFixIds([]);
    setHighlightCacheCard(false);
    window.setTimeout(() => {
      try {
        const result = analyzeWorkflowConfig(workflowText);
        setAnalysis(result);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to parse workflow config.');
      } finally {
        setIsAnalyzing(false);
      }
    }, 220);
  };

  const toggleApplyFix = (id: string) => {
    setAppliedFixIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyCacheAndFullOptimization = () => {
    const allIds = analysis.findings.map((f) => f.id);
    if (appliedFixIds.length === allIds.length) {
      setAppliedFixIds([]);
      setShowOptimizedYaml(false);
    } else {
      setAppliedFixIds(allIds);
      setShowOptimizedYaml(true);
      setHighlightCacheCard(false);
      onCacheFixTriggered?.();
    }
  };

  const handleCopyPatch = (id: string, snippet: string) => {
    navigator.clipboard?.writeText(snippet);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCopyFullYaml = () => {
    navigator.clipboard?.writeText(analysis.optimizedYaml);
    setCopiedFullYaml(true);
    window.setTimeout(() => setCopiedFullYaml(false), 1800);
  };

  const displayedReductionPercent =
    appliedFixIds.length > 0
      ? Math.round(
          ((analysis.baselineDurationSeconds - currentEstimatedDuration) /
            analysis.baselineDurationSeconds) *
            100
        )
      : analysis.reductionPercent;

  const latencyBars = useMemo(
    () =>
      computeStageLatencyBars(
        analysis.findings.slice(0, 4).map((finding) => {
          const baseStageSeconds = finding.timeWastedSeconds + 14;
          const optimizedStageSeconds = Math.max(
            6,
            Math.round(baseStageSeconds - finding.timeWastedSeconds)
          );
          const isApplied = appliedFixIds.includes(finding.id);
          return {
            id: finding.id,
            label: finding.stage,
            baselineSeconds: baseStageSeconds,
            optimizedSeconds: isApplied ? optimizedStageSeconds : baseStageSeconds,
          };
        })
      ),
    [analysis.findings, appliedFixIds]
  );

  const severityStyles: Record<'critical' | 'high' | 'medium', string> = {
    critical:
      'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/80',
    high:
      'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/80',
    medium:
      'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800/80',
  };

  const activePreset = PIPELINE_PRESETS.find((p) => p.id === selectedPresetId);
  const allFixesApplied =
    analysis.findings.length > 0 && appliedFixIds.length === analysis.findings.length;

  const displayedDurationSeconds =
    appliedFixIds.length > 0 ? currentEstimatedDuration : analysis.baselineDurationSeconds;
  const baselinePerRunUsd = estimatePerRunCostUsd(analysis.baselineDurationSeconds);
  const currentPerRunUsd = estimatePerRunCostUsd(displayedDurationSeconds);

  const bottleneckBanner = embedded && (
    <div
      data-testid="bottleneck-callout-banner"
      className={`rounded-xl border p-4 sm:p-5 transition-colors ${
        allFixesApplied
          ? 'border-emerald-500/70 bg-emerald-50/70 dark:bg-emerald-950/25'
          : highlightCacheCard
          ? 'border-amber-500 dark:border-amber-400 bg-amber-50/70 dark:bg-amber-950/25 ring-2 ring-amber-500/25'
          : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D]'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-mono font-semibold uppercase tracking-wider ${
                allFixesApplied
                  ? 'bg-emerald-100 dark:bg-emerald-900/50 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                  : 'bg-amber-100 dark:bg-amber-900/50 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
              }`}
            >
              {allFixesApplied
                ? `Auto-Cache Active · ${currentEstimatedDuration}s (-${displayedReductionPercent}%)`
                : `Uncached Bottleneck · ${analysis.baselineDurationSeconds}s · $${baselinePerRunUsd.toFixed(2)}/run`}
            </span>
            <span className="text-xs font-mono text-slate-600 dark:text-zinc-400 tabular-nums">
              {allFixesApplied
                ? `$${currentPerRunUsd.toFixed(2)}/run · $${currentMonthlySavedUsd.toFixed(0)}/mo saved`
                : `Target after cache: ${analysis.optimizedDurationSeconds}s (-${analysis.reductionPercent}%)`}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-zinc-200 leading-relaxed">
            {allFixesApplied
              ? `Patched ${analysis.findings.length} bottlenecks in ${analysis.pipelineName}. Build duration dropped ${analysis.baselineDurationSeconds}s → ${currentEstimatedDuration}s and live logs recorded CACHE HIT.`
              : `Detected cold dependency installs, full git history clones, and serial test execution in ${analysis.pipelineName}. Apply the automated cache & DAG patch to cut runtime by ${analysis.reductionPercent}%.`}
          </p>
        </div>

        <button
          type="button"
          data-testid="banner-apply-cache-fix"
          onClick={handleApplyCacheAndFullOptimization}
          className={`min-h-[44px] px-4 py-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            allFixesApplied
              ? 'bg-emerald-700 hover:bg-emerald-600 text-white'
              : 'bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 text-white'
          }`}
        >
          {allFixesApplied ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Auto-Cache Applied ({currentEstimatedDuration}s)</span>
            </>
          ) : (
            <>
              <Zap className="w-4 h-4" />
              <span>2. Apply Auto-Cache Fix</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  const metricsStrip = (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#11161D] border border-slate-200 dark:border-zinc-800 rounded-xl p-4 sm:p-6">
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-4 sm:gap-6">
        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            Baseline Run
          </div>
          <div
            data-testid="analyzer-baseline-duration"
            className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-50"
          >
            {analysis.baselineDurationSeconds}s
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
            ${baselinePerRunUsd.toFixed(2)}/run
          </div>
        </div>
        <div className="hidden sm:block">
          <ArrowRight className="w-4 h-4 text-slate-400 dark:text-zinc-500 shrink-0" />
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            {appliedFixIds.length > 0 ? 'Current Run' : 'Optimized Target'}
          </div>
          <div
            data-testid="analyzer-current-duration"
            className={`text-xl sm:text-2xl font-bold font-mono tabular-nums ${
              appliedFixIds.length > 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-blue-700 dark:text-blue-400'
            }`}
          >
            {appliedFixIds.length > 0
              ? `${currentEstimatedDuration}s`
              : `${analysis.optimizedDurationSeconds}s`}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
            ${(appliedFixIds.length > 0 ? currentPerRunUsd : estimatePerRunCostUsd(analysis.optimizedDurationSeconds)).toFixed(2)}/run
          </div>
        </div>
        <div className="hidden sm:block h-8 w-px bg-slate-200 dark:bg-zinc-800" />
        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">Speedup</div>
          <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            -{displayedReductionPercent}%
          </div>
        </div>
        <div className="hidden sm:block h-8 w-px bg-slate-200 dark:bg-zinc-800" />
        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            Est. Savings (2.5k runs/mo)
          </div>
          <div
            data-testid="analyzer-monthly-savings"
            className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-50"
          >
            ${currentMonthlySavedUsd.toFixed(0)}/mo
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        <button
          type="button"
          data-testid="apply-cache-fix-btn"
          onClick={handleApplyCacheAndFullOptimization}
          className={`min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            allFixesApplied
              ? 'bg-emerald-700 hover:bg-emerald-600 text-white'
              : 'bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 text-white'
          }`}
        >
          {allFixesApplied ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Cache &amp; DAG Applied ({currentEstimatedDuration}s)</span>
            </>
          ) : (
            <>
              <Zap className="w-3.5 h-3.5" />
              <span>
                Apply Cache Fix ({analysis.baselineDurationSeconds}s → {analysis.optimizedDurationSeconds}s)
              </span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleDownloadReport}
          className="min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-800 dark:text-zinc-100 text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          {reportDownloaded ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>PDF Saved</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              <span>PDF Report</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  const analyzerGrid = (
    <div id={embedded ? 'analyzer' : undefined} className="space-y-5">
      {bottleneckBanner}
      {embedded && metricsStrip}

      {/* Step-by-Step Stage Latency Breakdown Card (Collapsible on mobile to tame clutter) */}
      <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            <BarChart2 className="w-4 h-4" />
            <span>Detected Stage Latency Impact</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
              {appliedFixIds.length > 0
                ? `${appliedFixIds.length}/${analysis.findings.length} optimizations active`
                : `${analysis.findings.length} findings · ${analysis.parsedJobs.length} job${
                    analysis.parsedJobs.length === 1 ? '' : 's'
                  }`}
            </span>
            <button
              type="button"
              onClick={() => setMobileLatencyExpanded((prev) => !prev)}
              aria-expanded={mobileLatencyExpanded}
              className="md:hidden min-h-[36px] px-2.5 py-1 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-200"
            >
              {mobileLatencyExpanded ? 'Hide Bars' : 'Show Bars'}
            </button>
          </div>
        </div>

        <div
          className={`${mobileLatencyExpanded ? 'grid' : 'hidden md:grid'} mt-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5`}
          data-testid="analyzer-latency-bars"
        >
          {latencyBars.map((bar) => {
            const applied = appliedFixIds.includes(bar.id);
            const activeDuration = applied ? bar.optimizedSeconds : bar.baselineSeconds;
            const activeWidth = applied ? bar.optimizedWidthPct : bar.baselineWidthPct;
            return (
              <div
                key={bar.id}
                className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                    {bar.label}
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums shrink-0 ${
                      applied
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {activeDuration}s
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ease-out ${
                      applied ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.max(10, activeWidth)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                  <span>Base: {bar.baselineSeconds}s</span>
                  <span>
                    {applied ? `Saved ${bar.savedSeconds}s` : `Potential -${bar.reductionPct}%`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Workflow Config Editor + Optimized YAML Toggle */}
        <form
          onSubmit={handleRunAnalysis}
          className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] p-4 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <label
                htmlFor="workflow-yaml-input"
                className="text-sm font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2"
              >
                <Terminal className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>Paste Workflow YAML</span>
              </label>
              <span
                data-testid="analyzer-format-badge"
                className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-[11px] font-mono font-semibold text-slate-700 dark:text-zinc-200"
              >
                {analysis.formatLabel}
              </span>
            </div>

            {/* 4 Real-World Preset Pills (2x2 grid prevents label clipping) */}
            <div
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-[#090C10] rounded-lg border border-slate-200 dark:border-zinc-800 mb-3"
              role="group"
              aria-label="Workflow templates"
            >
              {PIPELINE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`preset-${preset.id}`}
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`min-h-[38px] sm:min-h-[34px] px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors truncate ${
                    selectedPresetId === preset.id
                      ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-sm font-semibold'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Input vs Optimized YAML View Switcher */}
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="inline-flex items-center gap-1 p-0.5 rounded-md bg-slate-100 dark:bg-[#090C10] border border-slate-200 dark:border-zinc-800 text-xs">
                <button
                  type="button"
                  onClick={() => setShowOptimizedYaml(false)}
                  className={`px-2.5 py-1 rounded font-medium transition-colors ${
                    !showOptimizedYaml
                      ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-xs'
                      : 'text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  Source YAML
                </button>
                <button
                  type="button"
                  data-testid="toggle-optimized-yaml"
                  onClick={() => setShowOptimizedYaml(true)}
                  className={`px-2.5 py-1 rounded font-medium transition-colors flex items-center gap-1 ${
                    showOptimizedYaml
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Optimized YAML</span>
                </button>
              </div>

              <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 truncate">
                {activePreset?.filename ?? 'workflow.yml'}
              </span>
            </div>

            {!showOptimizedYaml ? (
              <textarea
                id="workflow-yaml-input"
                data-testid="workflow-yaml-input"
                value={workflowText}
                onChange={(e) => {
                  setWorkflowText(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                rows={13}
                spellCheck={false}
                className="w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-[#0D1117] text-slate-200 font-mono text-xs leading-relaxed p-3.5 sm:p-4 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                placeholder="Paste any GitHub Actions (.github/workflows/*.yml) or GitLab CI (.gitlab-ci.yml)..."
              />
            ) : (
              <div className="rounded-lg border border-emerald-700/40 bg-[#0D1117] text-slate-200 overflow-hidden">
                <div className="px-3.5 py-2 bg-[#11161D] border-b border-zinc-800 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-emerald-400 font-semibold">
                    Generated Production-Ready YAML
                  </span>
                  <button
                    type="button"
                    data-testid="copy-optimized-yaml"
                    onClick={handleCopyFullYaml}
                    className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-[11px] font-medium flex items-center gap-1.5"
                  >
                    {copiedFullYaml ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>Copied YAML</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Optimized YAML</span>
                      </>
                    )}
                  </button>
                </div>
                <pre
                  data-testid="optimized-yaml-output"
                  className="p-3.5 sm:p-4 font-mono text-xs text-emerald-200 overflow-x-auto max-h-[300px] overflow-y-auto leading-relaxed"
                >
                  {analysis.optimizedYaml}
                </pre>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mt-3 px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500 dark:text-zinc-400 min-w-0">
              <div className="truncate">
                Pipeline:{' '}
                <span className="font-semibold text-slate-800 dark:text-zinc-200">
                  {analysis.pipelineName}
                </span>
              </div>
              <div className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                Jobs parsed: {analysis.parsedJobs.join(', ')}
              </div>
            </div>
            <button
              type="submit"
              data-testid="run-yaml-analysis"
              disabled={isAnalyzing}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {isAnalyzing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <SlidersHorizontal className="w-3.5 h-3.5" />
              )}
              <span>{isAnalyzing ? 'Parsing YAML...' : 'Analyze YAML'}</span>
            </button>
          </div>
        </form>

        {/* Right: Line-Referenced Findings & Unified Diffs */}
        <div className="lg:col-span-7 flex flex-col gap-4 min-w-0">
          <div
            key={`${analysis.pipelineName}-${analysis.findings.length}`}
            className="space-y-4 pc-fade-enter"
          >
            {analysis.findings.map((finding) => {
              const isApplied = appliedFixIds.includes(finding.id);
              const isHighlightedScenario =
                highlightCacheCard && finding.id === 'uncached-deps' && !isApplied;

              return (
                <div
                  key={finding.id}
                  data-testid={`finding-card-${finding.id}`}
                  className={`rounded-xl border p-4 sm:p-5 transition-colors ${
                    isApplied
                      ? 'border-emerald-600/60 bg-emerald-50/40 dark:bg-emerald-500/5'
                      : isHighlightedScenario
                      ? 'border-amber-500 dark:border-amber-400 bg-amber-50/40 dark:bg-amber-950/20 ring-2 ring-amber-500/30'
                      : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] hover:border-slate-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-2.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-zinc-400 mb-1.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 font-mono text-[11px] font-semibold text-slate-700 dark:text-zinc-200 tabular-nums">
                          Line {finding.lineNumber} · {finding.jobName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-mono font-semibold uppercase tracking-wider ${severityStyles[finding.severity]}`}
                        >
                          {finding.severity}
                        </span>
                        <span className="font-mono tabular-nums text-rose-700 dark:text-rose-400 font-semibold">
                          +{finding.timeWastedSeconds}s
                        </span>
                        <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                          saves ${finding.monthlyCostSavedUsd.toFixed(0)}/mo
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-zinc-50">
                        {finding.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      data-testid={`apply-fix-${finding.id}`}
                      onClick={() => toggleApplyFix(finding.id)}
                      className={`min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        isApplied
                          ? 'bg-emerald-700 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500'
                          : 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-500/20 border border-blue-200 dark:border-blue-500/30'
                      }`}
                    >
                      {isApplied ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Fix Applied</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-3.5 h-3.5" />
                          <span>Apply Fix (-{finding.timeWastedSeconds}s)</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-zinc-300 mb-3 leading-relaxed">
                    {finding.summary}{' '}
                    <span className="text-slate-900 dark:text-zinc-100 font-medium">
                      {finding.recommendation}
                    </span>
                  </p>

                  {/* Unified Diff Preview + Copy Patch */}
                  <div className="rounded-lg bg-[#0D1117] border border-zinc-800 overflow-hidden">
                    <div className="px-3.5 py-2 bg-[#11161D] border-b border-zinc-800 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400">
                        <Code2 className="w-3.5 h-3.5 text-blue-400" />
                        <span>Unified YAML Diff ({finding.stage})</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyPatch(finding.id, finding.patchSnippet)}
                        className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                        aria-label={`Copy optimization patch for ${finding.title}`}
                      >
                        {copiedId === finding.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy Patch</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="p-3 font-mono text-xs overflow-x-auto space-y-0.5">
                      {finding.diffLines.map((line, i) => (
                        <div
                          key={i}
                          className={`px-2 py-0.5 rounded whitespace-pre ${
                            line.type === 'remove'
                              ? 'bg-rose-500/15 text-rose-300'
                              : line.type === 'add'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'text-zinc-400'
                          }`}
                        >
                          {line.type === 'remove' ? '- ' : line.type === 'add' ? '+ ' : '  '}
                          {line.text}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return analyzerGrid;
  }

  return (
    <section
      id="analyzer"
      className="py-16 lg:py-20 bg-slate-50 dark:bg-[#0B0F14] border-y border-slate-200 dark:border-zinc-800/80 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-400 mb-2">
              Static YAML Bottleneck Analyzer
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 mb-3 text-balance">
              Isolate hidden CI slowdowns in seconds
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-400 leading-relaxed">
              Load a stack preset or paste workflow YAML to detect cold caches and serial test steps.
            </p>
          </div>
        </div>
        {metricsStrip}
        <div className="mt-6">{analyzerGrid}</div>
      </div>
    </section>
  );
};

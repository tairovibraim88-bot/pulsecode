import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Activity,
  Check,
  CheckCircle2,
  Cpu,
  Flame,
  HardDrive,
  RotateCcw,
  Server,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DEFAULT_AUTO_SCALE_POLICY,
  evaluateAutoScalePolicy,
  getRegionalLatencySnapshot,
  getResourceUtilizationData,
  type AutoScalePolicy,
  type ClusterLoadState,
  type PeakWindowKey,
  type RegionalLatencyMetric,
} from '../utils/telemetry';

interface SandboxTelemetryProps {
  embedded?: boolean;
}

export const useClusterTelemetryState = () => {
  const [uptime] = useState(99.99);
  const [avgBuildTime, setAvgBuildTime] = useState(41.2);
  const [activeRunners, setActiveRunners] = useState(1420);
  const [peakWindow, setPeakWindow] = useState<PeakWindowKey>('1h');
  const [policy, setPolicy] = useState<AutoScalePolicy>(DEFAULT_AUTO_SCALE_POLICY);
  const [loadState, setLoadState] = useState<ClusterLoadState>('nominal');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setAvgBuildTime((prev) => +(prev + (Math.random() * 0.4 - 0.2)).toFixed(1));
      setActiveRunners((prev) => prev + Math.floor(Math.random() * 7) - 3);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  const baseUtilization = useMemo(() => getResourceUtilizationData(peakWindow), [peakWindow]);

  const utilization = useMemo(() => {
    if (loadState === 'spike') {
      const spikePoints = baseUtilization.points.map((pt, idx) => ({
        ...pt,
        cpu: Math.min(98, pt.cpu + (idx >= baseUtilization.points.length - 2 ? 32 : 18)),
        memory: Math.min(92, pt.memory + (idx >= baseUtilization.points.length - 2 ? 24 : 12)),
        activeJobs: pt.activeJobs + 26,
      }));
      return {
        points: spikePoints,
        peakCpu: 95,
        peakMemory: 88,
        avgCpu: Math.min(94, baseUtilization.avgCpu + 22),
        avgMemory: Math.min(88, baseUtilization.avgMemory + 16),
      };
    }

    if (loadState === 'stabilized') {
      const calmPoints = baseUtilization.points.map((pt, idx) => ({
        ...pt,
        cpu: idx >= baseUtilization.points.length - 2 ? Math.max(42, pt.cpu - 16) : pt.cpu,
        memory: idx >= baseUtilization.points.length - 2 ? Math.max(48, pt.memory - 12) : pt.memory,
        activeJobs: Math.max(6, pt.activeJobs - 12),
      }));
      return {
        points: calmPoints,
        peakCpu: Math.min(72, baseUtilization.peakCpu),
        peakMemory: Math.min(68, baseUtilization.peakMemory),
        avgCpu: Math.max(48, baseUtilization.avgCpu - 8),
        avgMemory: Math.max(52, baseUtilization.avgMemory - 6),
      };
    }

    return baseUtilization;
  }, [baseUtilization, loadState]);

  const surgeTimerRef = React.useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (surgeTimerRef.current !== null) {
        window.clearTimeout(surgeTimerRef.current);
      }
    };
  }, []);

  const simulatedQueueDepth =
    loadState === 'spike'
      ? 48
      : loadState === 'stabilized'
      ? 0
      : utilization.points[utilization.points.length - 1]?.activeJobs ?? 24;

  const regionalLatencies = useMemo(
    () => getRegionalLatencySnapshot(loadState, activeRunners),
    [loadState, activeRunners]
  );

  const evaluation = useMemo(
    () =>
      evaluateAutoScalePolicy(
        policy,
        utilization.peakCpu,
        utilization.peakMemory,
        simulatedQueueDepth,
        activeRunners
      ),
    [policy, utilization.peakCpu, utilization.peakMemory, simulatedQueueDepth, activeRunners]
  );

  const simulateTrafficSpike = useCallback(() => {
    if (surgeTimerRef.current !== null) {
      window.clearTimeout(surgeTimerRef.current);
      surgeTimerRef.current = null;
    }
    setLoadState('spike');
    setPolicy((prev) => ({
      ...prev,
      enabled: true,
      cpuThresholdPercent: Math.min(prev.cpuThresholdPercent, 75),
      scaleStep: 240,
    }));
    setAvgBuildTime(64.8);
    setSavedBanner('Spike injected: 48 queued jobs across US/EU/AP — click Apply Auto-Scale to scale out.');
  }, []);

  const triggerSurgeAndAutoScale = useCallback(() => {
    if (surgeTimerRef.current !== null) {
      window.clearTimeout(surgeTimerRef.current);
      surgeTimerRef.current = null;
    }
    setLoadState('spike');
    setPolicy((prev) => ({
      ...prev,
      enabled: true,
      cpuThresholdPercent: 75,
      scaleStep: 240,
      maxRunners: Math.max(prev.maxRunners, 2400),
    }));
    setAvgBuildTime(61.5);
    setSavedBanner('10x PR surge detected (48 queued) — scaling ARM64 runner pool...');

    surgeTimerRef.current = window.setTimeout(() => {
      setActiveRunners(1960);
      setLoadState('stabilized');
      setAvgBuildTime(38.4);
      setSavedBanner('10x PR surge absorbed · 1,960 runners active · 0 queue backlog.');
      surgeTimerRef.current = null;
    }, 320);
  }, []);

  const handleApplyPolicy = useCallback(() => {
    if (surgeTimerRef.current !== null) {
      window.clearTimeout(surgeTimerRef.current);
      surgeTimerRef.current = null;
    }
    setPolicy(evaluation.clampedPolicy);
    if (loadState === 'spike' || evaluation.status === 'triggered') {
      const target = Math.max(activeRunners + evaluation.clampedPolicy.scaleStep, 1660);
      setActiveRunners(Math.min(evaluation.clampedPolicy.maxRunners, target));
      setLoadState('stabilized');
      setAvgBuildTime(38.4);
      setSavedBanner(
        `Scaled out +${evaluation.clampedPolicy.scaleStep} ARM64 runners — 0 queue backlog.`
      );
    } else {
      setSavedBanner(
        evaluation.clampedPolicy.enabled
          ? `Policy applied · +${evaluation.clampedPolicy.scaleStep} runners at CPU ≥ ${evaluation.clampedPolicy.cpuThresholdPercent}%`
          : 'Policy saved · Auto-scaling paused'
      );
    }
    window.setTimeout(() => setSavedBanner(null), 4000);
  }, [activeRunners, evaluation, loadState]);

  const handleResetPolicy = useCallback(() => {
    if (surgeTimerRef.current !== null) {
      window.clearTimeout(surgeTimerRef.current);
      surgeTimerRef.current = null;
    }
    setPolicy(DEFAULT_AUTO_SCALE_POLICY);
    setLoadState('nominal');
    setActiveRunners(1420);
    setAvgBuildTime(41.2);
    setSavedBanner('Restored default Auto-Scale Policy thresholds and nominal cluster load.');
    window.setTimeout(() => setSavedBanner(null), 3000);
  }, []);

  return {
    uptime,
    avgBuildTime,
    activeRunners,
    peakWindow,
    setPeakWindow,
    utilization,
    simulatedQueueDepth,
    loadState,
    regionalLatencies,
    policy,
    setPolicy,
    evaluation,
    savedBanner,
    simulateTrafficSpike,
    triggerSurgeAndAutoScale,
    handleApplyPolicy,
    handleResetPolicy,
  };
};

interface ClusterTelemetryCardProps {
  uptime: number;
  avgBuildTime: number;
  activeRunners: number;
  peakWindow: PeakWindowKey;
  setPeakWindow: (win: PeakWindowKey) => void;
  utilization: ReturnType<typeof getResourceUtilizationData>;
  loadState: ClusterLoadState;
  regionalLatencies: RegionalLatencyMetric[];
}

export const ClusterTelemetryCard: React.FC<ClusterTelemetryCardProps> = ({
  uptime,
  avgBuildTime,
  activeRunners,
  peakWindow,
  setPeakWindow,
  utilization,
  loadState,
  regionalLatencies,
}) => {
  return (
    <div
      id="status"
      className="h-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] p-4 sm:p-6 flex flex-col gap-5 transition-colors hover:border-slate-300 dark:hover:border-zinc-700"
    >
      {/* Header + 3 KPI figures */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-1">
            <Activity className="w-4 h-4" />
            <span>Cluster Telemetry &amp; Regions</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-50">
            Cluster CPU &amp; regional queue latency
          </h3>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
          <div>
            <div className="text-[11px] font-sans text-slate-500 dark:text-zinc-400">Uptime</div>
            <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">{uptime}%</div>
          </div>
          <div className="h-7 w-px bg-slate-200 dark:bg-zinc-800" />
          <div>
            <div className="text-[11px] font-sans text-slate-500 dark:text-zinc-400">Avg Build</div>
            <div className="text-sm font-bold text-slate-900 dark:text-zinc-100">{avgBuildTime}s</div>
          </div>
          <div className="h-7 w-px bg-slate-200 dark:bg-zinc-800" />
          <div>
            <div className="text-[11px] font-sans text-slate-500 dark:text-zinc-400">Runners</div>
            <div
              data-testid="cluster-active-runners"
              className="text-sm font-bold text-blue-700 dark:text-blue-400"
            >
              {activeRunners}
            </div>
          </div>
        </div>
      </div>

      {/* Saturation Progress Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>CPU Saturation</span>
            </span>
            <span
              className={`font-mono font-bold tabular-nums ${
                loadState === 'spike'
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-blue-700 dark:text-blue-400'
              }`}
            >
              {utilization.peakCpu}% peak
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ease-out ${
                loadState === 'spike'
                  ? 'bg-rose-600 dark:bg-rose-500'
                  : 'bg-blue-700 dark:bg-blue-500'
              }`}
              style={{ width: `${utilization.peakCpu}%` }}
            />
          </div>
        </div>

        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
              <span>Memory Saturation</span>
            </span>
            <span className="font-mono font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
              {utilization.peakMemory}% peak
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-slate-500 dark:bg-zinc-400 transition-all duration-300 ease-out"
              style={{ width: `${utilization.peakMemory}%` }}
            />
          </div>
        </div>
      </div>

      {/* Time window & legend */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-zinc-300">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-700 dark:bg-blue-500 inline-block" />
            <span className="font-mono tabular-nums">CPU Avg {utilization.avgCpu}%</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-zinc-300">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-500 inline-block" />
            <span className="font-mono tabular-nums">Mem Avg {utilization.avgMemory}%</span>
          </span>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#090C10] border border-slate-200 dark:border-zinc-800"
          role="group"
          aria-label="Peak utilization time window"
        >
          {(['1h', '6h', '24h'] as const).map((win) => (
            <button
              key={win}
              type="button"
              onClick={() => setPeakWindow(win)}
              className={`min-h-[38px] sm:min-h-0 px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                peakWindow === win
                  ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {win}
            </button>
          ))}
        </div>
      </div>

      {/* Area Chart */}
      <div className="min-w-0 h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={utilization.points}
            margin={{ top: 8, right: 10, left: -16, bottom: 0 }}
          >
            <defs>
              <linearGradient id="cpuGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.26} />
                <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="memGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#64748b" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#64748b" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
            <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0D1117',
                borderColor: '#27272a',
                borderRadius: '0.5rem',
                color: '#f8fafc',
                fontSize: '12px',
              }}
              formatter={(value, name) => [`${value ?? 0}%`, name === 'cpu' ? 'CPU Usage' : 'Memory Usage']}
            />
            <Area type="monotone" dataKey="cpu" name="cpu" stroke="#2563eb" strokeWidth={2.2} fill="url(#cpuGradient)" activeDot={{ r: 5 }} />
            <Area type="monotone" dataKey="memory" name="memory" stroke="#64748b" strokeWidth={1.8} fill="url(#memGradient)" activeDot={{ r: 4 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Live Regional Queue Latency Grid */}
      <div
        data-testid="regional-latency-grid"
        className="mt-auto grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-200 dark:border-zinc-800"
      >
        {regionalLatencies.map((reg) => {
          const isElevated = reg.status === 'elevated';
          const isStabilized = reg.status === 'stabilized';
          return (
            <div
              key={reg.id}
              data-testid={`region-card-${reg.id}`}
              className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between gap-2 transition-colors ${
                isElevated
                  ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30'
                  : isStabilized
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/20'
                  : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Server className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                    {reg.name}
                  </div>
                  <div
                    data-testid={`region-latency-${reg.id}`}
                    className={`text-[11px] font-mono tabular-nums ${
                      isElevated
                        ? 'text-amber-800 dark:text-amber-300 font-semibold'
                        : 'text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    {reg.queueLatencyMs}ms queue · {reg.activeNodes} nodes
                  </div>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold shrink-0 ${
                  isElevated
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isElevated ? 'bg-amber-500' : 'bg-emerald-600 dark:bg-emerald-400'
                  }`}
                />
                <span>{isElevated ? 'SPIKE' : isStabilized ? 'SCALED' : 'OK'}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface AutoScalePolicyCardProps {
  policy: AutoScalePolicy;
  setPolicy: React.Dispatch<React.SetStateAction<AutoScalePolicy>>;
  evaluation: ReturnType<typeof evaluateAutoScalePolicy>;
  utilization: ReturnType<typeof getResourceUtilizationData>;
  simulatedQueueDepth: number;
  loadState: ClusterLoadState;
  savedBanner: string | null;
  onSimulateSpike?: () => void;
  onApplyPolicy: () => void;
  onResetPolicy: () => void;
}

export const AutoScalePolicyCard: React.FC<AutoScalePolicyCardProps> = ({
  policy,
  setPolicy,
  evaluation,
  utilization,
  simulatedQueueDepth,
  loadState,
  savedBanner,
  onSimulateSpike,
  onApplyPolicy,
  onResetPolicy,
}) => {
  return (
    <div
      id="autoscale-policy"
      className="h-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] p-4 sm:p-6 flex flex-col gap-5 transition-colors hover:border-slate-300 dark:hover:border-zinc-700"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-1">
            <SlidersHorizontal className="w-4 h-4" />
            <span>Auto-Scale Policy Engine</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-50">
            Elastic runner scaling thresholds
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <span
            data-testid="autoscale-status-badge"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold whitespace-nowrap ${
              loadState === 'spike' || evaluation.status === 'triggered'
                ? 'bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                : loadState === 'stabilized'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : evaluation.status === 'standby'
                ? 'bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-400'
                : 'bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>
              {loadState === 'spike' || evaluation.status === 'triggered'
                ? 'Scale-Out Triggered'
                : loadState === 'stabilized'
                ? 'Scaled & Stabilized'
                : evaluation.status === 'standby'
                ? 'Armed · Standby'
                : 'Policy Paused'}
            </span>
          </span>

          <button
            type="button"
            role="switch"
            aria-checked={policy.enabled}
            aria-label="Enable automatic build environment scaling"
            onClick={() => setPolicy((prev) => ({ ...prev, enabled: !prev.enabled }))}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              policy.enabled ? 'bg-blue-700 dark:bg-blue-600' : 'bg-slate-300 dark:bg-zinc-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                policy.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Threshold Sliders with >= 44px touch target wrappers */}
      <div className="space-y-3">
        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10]">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="cpu-threshold-range" className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>CPU Trigger Threshold</span>
            </label>
            <span className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
              {policy.cpuThresholdPercent}% (Peak {utilization.peakCpu}%)
            </span>
          </div>
          <div className="min-h-[44px] flex items-center">
            <input
              id="cpu-threshold-range"
              type="range"
              min={50}
              max={95}
              step={5}
              value={policy.cpuThresholdPercent}
              disabled={!policy.enabled}
              onChange={(e) => setPolicy((prev) => ({ ...prev, cpuThresholdPercent: Number(e.target.value) }))}
              className="w-full h-2 accent-blue-700 dark:accent-blue-500 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
            />
          </div>
        </div>

        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10]">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="memory-threshold-range" className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>Memory Trigger Threshold</span>
            </label>
            <span className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
              {policy.memoryThresholdPercent}% (Peak {utilization.peakMemory}%)
            </span>
          </div>
          <div className="min-h-[44px] flex items-center">
            <input
              id="memory-threshold-range"
              type="range"
              min={50}
              max={95}
              step={5}
              value={policy.memoryThresholdPercent}
              disabled={!policy.enabled}
              onChange={(e) => setPolicy((prev) => ({ ...prev, memoryThresholdPercent: Number(e.target.value) }))}
              className="w-full h-2 accent-blue-700 dark:accent-blue-500 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
            />
          </div>
        </div>

        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10]">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="queue-depth-range" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Queued Jobs Limit
            </label>
            <span
              data-testid="autoscale-queue-depth"
              className="text-xs font-mono font-bold text-slate-900 dark:text-zinc-100 tabular-nums"
            >
              {policy.queueDepthLimit} jobs (Now {simulatedQueueDepth})
            </span>
          </div>
          <div className="min-h-[44px] flex items-center">
            <input
              id="queue-depth-range"
              type="range"
              min={5}
              max={60}
              step={1}
              value={policy.queueDepthLimit}
              disabled={!policy.enabled}
              onChange={(e) => setPolicy((prev) => ({ ...prev, queueDepthLimit: Number(e.target.value) }))}
              className="w-full h-2 accent-blue-700 dark:accent-blue-500 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
            />
          </div>
        </div>
      </div>

      {/* Runner Bounds & Cooldown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label htmlFor="min-runners-input" className="block text-[11px] font-medium text-slate-500 dark:text-zinc-400 mb-1">
            Min Warm
          </label>
          <input
            id="min-runners-input"
            type="number"
            min={200}
            max={policy.maxRunners}
            step={50}
            value={policy.minRunners}
            disabled={!policy.enabled}
            onChange={(e) => setPolicy((prev) => ({ ...prev, minRunners: Number(e.target.value) || 200 }))}
            className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] text-slate-900 dark:text-zinc-100 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
          />
        </div>
        <div>
          <label htmlFor="max-runners-input" className="block text-[11px] font-medium text-slate-500 dark:text-zinc-400 mb-1">
            Max Burst
          </label>
          <input
            id="max-runners-input"
            type="number"
            min={policy.minRunners}
            max={5000}
            step={100}
            value={policy.maxRunners}
            disabled={!policy.enabled}
            onChange={(e) => setPolicy((prev) => ({ ...prev, maxRunners: Number(e.target.value) || prev.minRunners }))}
            className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] text-slate-900 dark:text-zinc-100 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
          />
        </div>
        <div>
          <label htmlFor="scale-step-select" className="block text-[11px] font-medium text-slate-500 dark:text-zinc-400 mb-1">
            Increment
          </label>
          <select
            id="scale-step-select"
            value={policy.scaleStep}
            disabled={!policy.enabled}
            onChange={(e) => setPolicy((prev) => ({ ...prev, scaleStep: Number(e.target.value) }))}
            className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] text-slate-900 dark:text-zinc-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
          >
            <option value={60}>+60</option>
            <option value={120}>+120</option>
            <option value={240}>+240</option>
          </select>
        </div>
        <div>
          <label htmlFor="cooldown-select" className="block text-[11px] font-medium text-slate-500 dark:text-zinc-400 mb-1">
            Cooldown
          </label>
          <select
            id="cooldown-select"
            value={policy.cooldownSeconds}
            disabled={!policy.enabled}
            onChange={(e) => setPolicy((prev) => ({ ...prev, cooldownSeconds: Number(e.target.value) }))}
            className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] text-slate-900 dark:text-zinc-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
          >
            <option value={60}>60s</option>
            <option value={120}>120s</option>
            <option value={300}>300s</option>
          </select>
        </div>
      </div>

      {/* Footer & Inline Confirmation */}
      <div className="mt-auto pt-4 border-t border-slate-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-slate-700 dark:text-zinc-200">
            {evaluation.reason}
          </div>
          {savedBanner && (
            <div
              role="status"
              data-testid="autoscale-saved-banner"
              className="pc-fade-enter text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 mt-1"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{savedBanner}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onSimulateSpike && (
            <button
              type="button"
              data-testid="trigger-traffic-spike-btn"
              onClick={onSimulateSpike}
              className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/70 text-amber-800 dark:text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Simulate Spike</span>
            </button>
          )}
          <button
            type="button"
            onClick={onResetPolicy}
            className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#090C10] hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-700 dark:text-zinc-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            data-testid="apply-autoscale-policy-btn"
            onClick={onApplyPolicy}
            className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{loadState === 'spike' ? 'Apply Auto-Scale' : 'Apply Policy'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const SystemStatus: React.FC<SandboxTelemetryProps> = ({ embedded = false }) => {
  const state = useClusterTelemetryState();

  const content = (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-6 min-w-0">
        <ClusterTelemetryCard
          uptime={state.uptime}
          avgBuildTime={state.avgBuildTime}
          activeRunners={state.activeRunners}
          peakWindow={state.peakWindow}
          setPeakWindow={state.setPeakWindow}
          utilization={state.utilization}
          loadState={state.loadState}
          regionalLatencies={state.regionalLatencies}
        />
      </div>
      <div className="lg:col-span-6 min-w-0">
        <AutoScalePolicyCard
          policy={state.policy}
          setPolicy={state.setPolicy}
          evaluation={state.evaluation}
          utilization={state.utilization}
          simulatedQueueDepth={state.simulatedQueueDepth}
          loadState={state.loadState}
          savedBanner={state.savedBanner}
          onSimulateSpike={state.simulateTrafficSpike}
          onApplyPolicy={state.handleApplyPolicy}
          onResetPolicy={state.handleResetPolicy}
        />
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <section className="py-16 bg-slate-50 dark:bg-[#0B0F14] border-y border-slate-200 dark:border-zinc-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">{content}</div>
    </section>
  );
};

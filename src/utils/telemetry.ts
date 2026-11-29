export type PeakWindowKey = '1h' | '6h' | '24h';

export interface ResourceUtilizationPoint {
  time: string;
  cpu: number;
  memory: number;
  activeJobs: number;
}

export interface ResourceUtilizationSummary {
  points: ResourceUtilizationPoint[];
  peakCpu: number;
  peakMemory: number;
  avgCpu: number;
  avgMemory: number;
}

const RESOURCE_WINDOWS: Record<PeakWindowKey, ResourceUtilizationPoint[]> = {
  '1h': [
    { time: '02:00', cpu: 44, memory: 52, activeJobs: 18 },
    { time: '02:10', cpu: 62, memory: 61, activeJobs: 29 },
    { time: '02:20', cpu: 86, memory: 74, activeJobs: 47 },
    { time: '02:30', cpu: 91, memory: 82, activeJobs: 56 },
    { time: '02:40', cpu: 78, memory: 76, activeJobs: 41 },
    { time: '02:50', cpu: 68, memory: 69, activeJobs: 33 },
    { time: '03:00', cpu: 54, memory: 58, activeJobs: 24 },
  ],
  '6h': [
    { time: '21:00', cpu: 38, memory: 47, activeJobs: 14 },
    { time: '22:00', cpu: 51, memory: 55, activeJobs: 22 },
    { time: '23:00', cpu: 74, memory: 68, activeJobs: 39 },
    { time: '00:00', cpu: 93, memory: 85, activeJobs: 61 },
    { time: '01:00', cpu: 84, memory: 79, activeJobs: 48 },
    { time: '02:00', cpu: 66, memory: 64, activeJobs: 31 },
    { time: '03:00', cpu: 59, memory: 60, activeJobs: 27 },
  ],
  '24h': [
    { time: '04:00', cpu: 29, memory: 41, activeJobs: 9 },
    { time: '08:00', cpu: 57, memory: 59, activeJobs: 26 },
    { time: '12:00', cpu: 89, memory: 81, activeJobs: 54 },
    { time: '16:00', cpu: 94, memory: 86, activeJobs: 64 },
    { time: '20:00', cpu: 76, memory: 72, activeJobs: 43 },
    { time: '00:00', cpu: 63, memory: 65, activeJobs: 30 },
    { time: '03:00', cpu: 49, memory: 54, activeJobs: 21 },
  ],
};

export function getResourceUtilizationData(windowKey: PeakWindowKey): ResourceUtilizationSummary {
  const points = RESOURCE_WINDOWS[windowKey];
  const peakCpu = Math.max(...points.map((p) => p.cpu));
  const peakMemory = Math.max(...points.map((p) => p.memory));
  const avgCpu = Math.round(points.reduce((acc, p) => acc + p.cpu, 0) / points.length);
  const avgMemory = Math.round(points.reduce((acc, p) => acc + p.memory, 0) / points.length);

  return {
    points,
    peakCpu,
    peakMemory,
    avgCpu,
    avgMemory,
  };
}

export type ClusterLoadState = 'nominal' | 'spike' | 'stabilized';

export interface RegionalLatencyMetric {
  id: string;
  name: string;
  queueLatencyMs: number;
  baselineMs: number;
  activeNodes: number;
  status: 'nominal' | 'elevated' | 'stabilized';
}

const BASE_REGIONS: Array<{ id: string; name: string; baseMs: number; baseNodes: number }> = [
  { id: 'us-east', name: 'US East (Virginia)', baseMs: 12, baseNodes: 520 },
  { id: 'eu-central', name: 'EU Central (Frankfurt)', baseMs: 24, baseNodes: 380 },
  { id: 'ap-south', name: 'AP South (Tokyo)', baseMs: 48, baseNodes: 260 },
  { id: 'us-west', name: 'US West (Oregon)', baseMs: 18, baseNodes: 260 },
];

export function getRegionalLatencySnapshot(
  loadState: ClusterLoadState,
  activeRunners = 1420
): RegionalLatencyMetric[] {
  const runnerScaleRatio = Math.max(0.9, activeRunners / 1420);

  return BASE_REGIONS.map((region) => {
    const scaledNodes = Math.round(region.baseNodes * runnerScaleRatio);
    if (loadState === 'spike') {
      const spikeMultiplier = region.id === 'ap-south' ? 2.9 : region.id === 'eu-central' ? 3.4 : 3.8;
      return {
        id: region.id,
        name: region.name,
        queueLatencyMs: Math.round(region.baseMs * spikeMultiplier),
        baselineMs: region.baseMs,
        activeNodes: scaledNodes,
        status: 'elevated',
      };
    }

    if (loadState === 'stabilized') {
      const stabilizedMs = Math.max(region.baseMs - 1, Math.round(region.baseMs * 0.96));
      return {
        id: region.id,
        name: region.name,
        queueLatencyMs: stabilizedMs,
        baselineMs: region.baseMs,
        activeNodes: Math.round(scaledNodes * 1.15),
        status: 'stabilized',
      };
    }

    return {
      id: region.id,
      name: region.name,
      queueLatencyMs: region.baseMs,
      baselineMs: region.baseMs,
      activeNodes: scaledNodes,
      status: 'nominal',
    };
  });
}

export type LogLevel = 'info' | 'warning' | 'error';

export interface LogStreamEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  stage: string;
  message: string;
}

export const INITIAL_LOG_STREAM: LogStreamEntry[] = [
  {
    id: 'log-1',
    timestamp: '04:38:10',
    level: 'info',
    stage: 'checkout',
    message: 'Cloned main@8f92c3a into isolated ARM64 runner (us-east-1a).',
  },
  {
    id: 'log-2',
    timestamp: '04:38:14',
    level: 'info',
    stage: 'cache',
    message: 'PulseCache hit 98.4% (1,142 modules hydrated in 1.8s).',
  },
  {
    id: 'log-3',
    timestamp: '04:38:22',
    level: 'warning',
    stage: 'lint',
    message: 'Deprecated React lifecycle import detected in legacy-bridge.ts (non-blocking).',
  },
  {
    id: 'log-4',
    timestamp: '04:38:31',
    level: 'info',
    stage: 'test',
    message: 'Sharded E2E suite completed across 8 workers (1,420/1,420 passed).',
  },
  {
    id: 'log-5',
    timestamp: '04:38:39',
    level: 'warning',
    stage: 'bundle',
    message: 'Vendor chunk exceeds 180 kB budget before Brotli compression (184.2 kB).',
  },
  {
    id: 'log-6',
    timestamp: '04:38:44',
    level: 'info',
    stage: 'deploy',
    message: 'Edge preview verified (200 OK in 11ms) · deployment promoted.',
  },
];

export function filterLogEvents(
  logs: LogStreamEntry[],
  level: LogLevel | 'all',
  searchQuery = ''
): LogStreamEntry[] {
  const byLevel = level === 'all' ? logs : logs.filter((entry) => entry.level === level);
  const needle = searchQuery.trim().toLowerCase();
  if (!needle) return byLevel;

  return byLevel.filter(
    (entry) =>
      entry.message.toLowerCase().includes(needle) ||
      entry.stage.toLowerCase().includes(needle) ||
      entry.timestamp.toLowerCase().includes(needle)
  );
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

export function splitLogMessageForHighlight(text: string, query: string): HighlightSegment[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return [{ text, match: false }];
  }

  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const segments: HighlightSegment[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const matchIndex = lowerText.indexOf(lowerQuery, cursor);
    if (matchIndex === -1) {
      segments.push({ text: text.slice(cursor), match: false });
      break;
    }
    if (matchIndex > cursor) {
      segments.push({ text: text.slice(cursor, matchIndex), match: false });
    }
    segments.push({
      text: text.slice(matchIndex, matchIndex + trimmed.length),
      match: true,
    });
    cursor = matchIndex + trimmed.length;
  }

  return segments.length > 0 ? segments : [{ text, match: false }];
}

export interface AutoScalePolicy {
  enabled: boolean;
  cpuThresholdPercent: number;
  memoryThresholdPercent: number;
  queueDepthLimit: number;
  minRunners: number;
  maxRunners: number;
  scaleStep: number;
  cooldownSeconds: number;
}

export const DEFAULT_AUTO_SCALE_POLICY: AutoScalePolicy = {
  enabled: true,
  cpuThresholdPercent: 80,
  memoryThresholdPercent: 85,
  queueDepthLimit: 24,
  minRunners: 1200,
  maxRunners: 2400,
  scaleStep: 120,
  cooldownSeconds: 120,
};

export interface AutoScaleEvaluation {
  status: 'triggered' | 'standby' | 'disabled';
  reason: string;
  recommendedRunners: number;
  clampedPolicy: AutoScalePolicy;
}

export function evaluateAutoScalePolicy(
  policy: AutoScalePolicy,
  currentCpu: number,
  currentMemory: number,
  queuedJobs: number,
  activeRunners = 1420
): AutoScaleEvaluation {
  const minRunners = Math.max(100, Math.min(policy.minRunners, 5000));
  const maxRunners = Math.max(minRunners, Math.min(policy.maxRunners, 10000));
  const clampedPolicy: AutoScalePolicy = {
    ...policy,
    cpuThresholdPercent: Math.max(40, Math.min(98, Math.round(policy.cpuThresholdPercent))),
    memoryThresholdPercent: Math.max(40, Math.min(98, Math.round(policy.memoryThresholdPercent))),
    queueDepthLimit: Math.max(1, Math.min(200, Math.round(policy.queueDepthLimit))),
    minRunners,
    maxRunners,
    scaleStep: Math.max(10, Math.min(1000, Math.round(policy.scaleStep))),
    cooldownSeconds: Math.max(30, Math.min(900, Math.round(policy.cooldownSeconds))),
  };

  if (!clampedPolicy.enabled) {
    return {
      status: 'disabled',
      reason: 'Auto-scaling paused at fixed capacity.',
      recommendedRunners: Math.min(maxRunners, Math.max(minRunners, activeRunners)),
      clampedPolicy,
    };
  }

  const triggers: string[] = [];
  if (currentCpu >= clampedPolicy.cpuThresholdPercent) {
    triggers.push(`CPU ${currentCpu}% ≥ ${clampedPolicy.cpuThresholdPercent}%`);
  }
  if (currentMemory >= clampedPolicy.memoryThresholdPercent) {
    triggers.push(`Mem ${currentMemory}% ≥ ${clampedPolicy.memoryThresholdPercent}%`);
  }
  if (queuedJobs >= clampedPolicy.queueDepthLimit) {
    triggers.push(`Queue ${queuedJobs} ≥ ${clampedPolicy.queueDepthLimit}`);
  }

  if (triggers.length > 0) {
    const target = Math.min(
      maxRunners,
      Math.max(minRunners, activeRunners + clampedPolicy.scaleStep)
    );
    return {
      status: 'triggered',
      reason: `Scale-out active (${triggers.join(' · ')}) — adding +${Math.max(0, target - activeRunners)} runners.`,
      recommendedRunners: target,
      clampedPolicy,
    };
  }

  return {
    status: 'standby',
    reason: `Within thresholds (CPU ${currentCpu}%, Mem ${currentMemory}%, Queue ${queuedJobs}).`,
    recommendedRunners: Math.min(maxRunners, Math.max(minRunners, activeRunners)),
    clampedPolicy,
  };
}

export function serializeLogsToJson(
  logs: LogStreamEntry[],
  metadata?: { levelFilter: LogLevel | 'all'; searchQuery: string }
): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      filter: {
        level: metadata?.levelFilter ?? 'all',
        searchQuery: metadata?.searchQuery ?? '',
      },
      totalEntries: logs.length,
      entries: logs,
    },
    null,
    2
  );
}

export type BillingPlanTier = 'hobby' | 'pro' | 'enterprise';

export interface CostEstimateInput {
  plan: BillingPlanTier;
  monthlyBuilds: number;
  avgMinutesPerBuild: number;
  cpuUtilizationPercent: number;
  memoryUtilizationPercent: number;
}

export interface CostEstimateSummary {
  plan: BillingPlanTier;
  planLabel: string;
  baseSubscriptionUsd: number;
  includedMinutes: number | null;
  totalComputeMinutes: number;
  billableOverageMinutes: number;
  computeOverageUsd: number;
  estimatedMonthlyTotalUsd: number;
  costPerBuildUsd: number;
  legacyRunnerCostUsd: number;
  efficiencySavingsUsd: number;
}

const PLAN_CONFIG: Record<
  BillingPlanTier,
  {
    label: string;
    baseUsd: number;
    includedMinutes: number | null;
    overageRatePerMin: number;
    clusterMultiplier: number;
  }
> = {
  hobby: {
    label: 'Hobby',
    baseUsd: 0,
    includedMinutes: 500,
    overageRatePerMin: 0.014,
    clusterMultiplier: 1.0,
  },
  pro: {
    label: 'Pro',
    baseUsd: 39,
    includedMinutes: 10000,
    overageRatePerMin: 0.008,
    clusterMultiplier: 1.0,
  },
  enterprise: {
    label: 'Enterprise',
    baseUsd: 159,
    includedMinutes: null,
    overageRatePerMin: 0.004,
    clusterMultiplier: 0.85,
  },
};

export function calculateComputeCostEstimate(input: CostEstimateInput): CostEstimateSummary {
  const cfg = PLAN_CONFIG[input.plan];
  const monthlyBuilds = Math.max(10, Math.round(input.monthlyBuilds));
  const avgMinutesPerBuild = Math.max(0.5, Number(input.avgMinutesPerBuild));
  const utilizationFactor =
    0.85 + ((input.cpuUtilizationPercent + input.memoryUtilizationPercent) / 200) * 0.35;

  const totalComputeMinutes = Math.round(monthlyBuilds * avgMinutesPerBuild);
  const billableOverageMinutes =
    cfg.includedMinutes === null ? 0 : Math.max(0, totalComputeMinutes - cfg.includedMinutes);

  const computeOverageUsd =
    input.plan === 'enterprise'
      ? Math.round(totalComputeMinutes * 0.003 * utilizationFactor * cfg.clusterMultiplier * 100) /
        100
      : Math.round(billableOverageMinutes * cfg.overageRatePerMin * utilizationFactor * 100) / 100;

  const estimatedMonthlyTotalUsd = Math.round((cfg.baseUsd + computeOverageUsd) * 100) / 100;
  const costPerBuildUsd = Math.round((estimatedMonthlyTotalUsd / monthlyBuilds) * 1000) / 1000;

  // Benchmark against uncached 2-vCPU runners (~2.4x slower duration at $0.012/min)
  const legacyRunnerCostUsd = Math.round(totalComputeMinutes * 2.4 * 0.012 * 100) / 100;
  const efficiencySavingsUsd = Math.max(
    0,
    Math.round((legacyRunnerCostUsd - estimatedMonthlyTotalUsd) * 100) / 100
  );

  return {
    plan: input.plan,
    planLabel: cfg.label,
    baseSubscriptionUsd: cfg.baseUsd,
    includedMinutes: cfg.includedMinutes,
    totalComputeMinutes,
    billableOverageMinutes,
    computeOverageUsd,
    estimatedMonthlyTotalUsd,
    costPerBuildUsd,
    legacyRunnerCostUsd,
    efficiencySavingsUsd,
  };
}

export function createBuildLogSequence(
  outcome: 'success' | 'failure',
  baseId = Date.now()
): LogStreamEntry[] {
  const now = new Date();
  const fmt = (offsetSec: number) => {
    const d = new Date(now.getTime() + offsetSec * 1000);
    return d.toTimeString().slice(0, 8);
  };

  if (outcome === 'failure') {
    return [
      {
        id: `${baseId}-1`,
        timestamp: fmt(0),
        level: 'info',
        stage: 'setup',
        message: 'Dispatching build job to 32-vCPU ARM64 runner...',
      },
      {
        id: `${baseId}-2`,
        timestamp: fmt(1),
        level: 'warning',
        stage: 'cache',
        message: 'Partial cache miss on lockfile delta; rebuilding 14 workspace packages.',
      },
      {
        id: `${baseId}-3`,
        timestamp: fmt(2),
        level: 'error',
        stage: 'test',
        message: 'Integration assertion failed in auth/token-rotation.spec.ts (timeout 5000ms).',
      },
      {
        id: `${baseId}-4`,
        timestamp: fmt(3),
        level: 'error',
        stage: 'deploy',
        message: 'Pipeline aborted with exit code 1. Production rollout blocked safely.',
      },
    ];
  }

  return [
    {
      id: `${baseId}-1`,
      timestamp: fmt(0),
      level: 'info',
      stage: 'setup',
      message: 'Dispatching build job to 32-vCPU ARM64 runner...',
    },
    {
      id: `${baseId}-2`,
      timestamp: fmt(1),
      level: 'info',
      stage: 'build',
      message: 'Compiled 18 micro-frontends with 98.9% remote cache hit.',
    },
    {
      id: `${baseId}-3`,
      timestamp: fmt(2),
      level: 'warning',
      stage: 'audit',
      message: '1 low-severity transitive advisory suppressed via .pulseignore.',
    },
    {
      id: `${baseId}-4`,
      timestamp: fmt(3),
      level: 'info',
      stage: 'deploy',
      message: 'Zero-downtime edge rollout completed in 39s (18 PoPs healthy).',
    },
  ];
}

export function createCacheHitLogEntry(baseId = Date.now()): LogStreamEntry {
  const timestamp = new Date().toTimeString().slice(0, 8);
  return {
    id: `cache-hit-${baseId}`,
    timestamp,
    level: 'info',
    stage: 'cache',
    message:
      'CACHE HIT: PulseCache hydrated node_modules & Next.js SWC cache in 1.8s (464s -> 68s, -85%).',
  };
}

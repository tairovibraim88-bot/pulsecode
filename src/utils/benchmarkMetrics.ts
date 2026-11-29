export type BenchmarkCohortId =
  | 'saas-growth'
  | 'fintech-regulated'
  | 'ai-ml-infra'
  | 'enterprise-monorepo';

export type BenchmarkBaseline = 'p50' | 'p90';

export type BenchmarkAxisKey =
  | 'buildDuration'
  | 'queueWaitTime'
  | 'testSpeed'
  | 'cacheHitRate'
  | 'deploymentFrequency'
  | 'recoveryTime';

export interface BenchmarkAxisPoint {
  axisKey: BenchmarkAxisKey;
  metric: string;
  shortLabel: string;
  teamScore: number;
  cohortScore: number;
  teamRaw: string;
  cohortRaw: string;
  gapPoints: number;
  directionHint: 'lower is better' | 'higher is better';
  recommendation: string;
}

export interface BenchmarkBottleneckCallout {
  axisKey: BenchmarkAxisKey;
  metric: string;
  teamScore: number;
  cohortScore: number;
  gapPoints: number;
  teamRaw: string;
  cohortRaw: string;
  severity: 'critical' | 'moderate' | 'watch';
  recommendation: string;
}

export interface CohortProfile {
  id: BenchmarkCohortId;
  label: string;
  description: string;
  sampleSize: string;
  axes: Record<
    BenchmarkAxisKey,
    {
      metric: string;
      shortLabel: string;
      directionHint: 'lower is better' | 'higher is better';
      teamRaw: string;
      teamScore: number;
      p50Raw: string;
      p50Score: number;
      p90Raw: string;
      p90Score: number;
      recommendation: string;
    }
  >;
}

export const BENCHMARK_COHORTS: Record<BenchmarkCohortId, CohortProfile> = {
  'saas-growth': {
    id: 'saas-growth',
    label: 'High-Growth SaaS',
    description: 'TypeScript and microservice teams shipping daily.',
    sampleSize: '410 engineering orgs',
    axes: {
      buildDuration: {
        metric: 'Build Duration',
        shortLabel: 'Build Duration',
        directionHint: 'lower is better',
        teamRaw: '42s',
        teamScore: 91,
        p50Raw: '3m 48s',
        p50Score: 61,
        p90Raw: '38s',
        p90Score: 94,
        recommendation: 'Store Vite & SWC caches on NVMe edge volumes.',
      },
      queueWaitTime: {
        metric: 'Queue Wait Time',
        shortLabel: 'Queue Wait',
        directionHint: 'lower is better',
        teamRaw: '1.4s',
        teamScore: 95,
        p50Raw: '28.5s',
        p50Score: 58,
        p90Raw: '2.0s',
        p90Score: 92,
        recommendation: 'Hold 1,200+ warm ARM64 runners during peak hours.',
      },
      testSpeed: {
        metric: 'Test Speed',
        shortLabel: 'Test Speed',
        directionHint: 'lower is better',
        teamRaw: '1m 52s',
        teamScore: 68,
        p50Raw: '2m 15s',
        p50Score: 59,
        p90Raw: '46s',
        p90Score: 90,
        recommendation: 'Increase dynamic E2E shard factor from 8 to 16.',
      },
      cacheHitRate: {
        metric: 'Cache Hit Rate',
        shortLabel: 'Cache Hit Rate',
        directionHint: 'higher is better',
        teamRaw: '98.4%',
        teamScore: 97,
        p50Raw: '64.0%',
        p50Score: 62,
        p90Raw: '94.5%',
        p90Score: 93,
        recommendation: 'Pin lockfile cache keys across preview branches.',
      },
      deploymentFrequency: {
        metric: 'Deployment Frequency',
        shortLabel: 'Deploy Freq',
        directionHint: 'higher is better',
        teamRaw: '14.2 / day',
        teamScore: 86,
        p50Raw: '3.4 / day',
        p50Score: 54,
        p90Raw: '18.5 / day',
        p90Score: 94,
        recommendation: 'Auto-merge green dependency and docs PRs.',
      },
      recoveryTime: {
        metric: 'Recovery Time',
        shortLabel: 'Recovery Time',
        directionHint: 'lower is better',
        teamRaw: '11m 40s',
        teamScore: 64,
        p50Raw: '24m 00s',
        p50Score: 49,
        p90Raw: '4m 15s',
        p90Score: 89,
        recommendation: 'Trigger canary rollbacks within 60s of 5xx spikes.',
      },
    },
  },
  'fintech-regulated': {
    id: 'fintech-regulated',
    label: 'Fintech & Payments',
    description: 'Regulated ledgers with SBOM and SAST gates.',
    sampleSize: '185 regulated teams',
    axes: {
      buildDuration: {
        metric: 'Build Duration',
        shortLabel: 'Build Duration',
        directionHint: 'lower is better',
        teamRaw: '1m 08s',
        teamScore: 87,
        p50Raw: '6m 12s',
        p50Score: 52,
        p90Raw: '1m 02s',
        p90Score: 90,
        recommendation: 'Pre-bake Alpine and CycloneDX layers in snapshots.',
      },
      queueWaitTime: {
        metric: 'Queue Wait Time',
        shortLabel: 'Queue Wait',
        directionHint: 'lower is better',
        teamRaw: '2.1s',
        teamScore: 92,
        p50Raw: '44.0s',
        p50Score: 50,
        p90Raw: '3.0s',
        p90Score: 89,
        recommendation: 'Reserve dedicated SOC2 warm slots for release tags.',
      },
      testSpeed: {
        metric: 'Test Speed',
        shortLabel: 'Test Speed',
        directionHint: 'lower is better',
        teamRaw: '3m 04s',
        teamScore: 63,
        p50Raw: '5m 30s',
        p50Score: 46,
        p90Raw: '1m 20s',
        p90Score: 88,
        recommendation: 'Parallelize ephemeral Postgres fixtures per test shard.',
      },
      cacheHitRate: {
        metric: 'Cache Hit Rate',
        shortLabel: 'Cache Hit Rate',
        directionHint: 'higher is better',
        teamRaw: '93.2%',
        teamScore: 89,
        p50Raw: '58.0%',
        p50Score: 56,
        p90Raw: '91.0%',
        p90Score: 87,
        recommendation: 'Cache signed Rust and Go vendor crates per commit.',
      },
      deploymentFrequency: {
        metric: 'Deployment Frequency',
        shortLabel: 'Deploy Freq',
        directionHint: 'higher is better',
        teamRaw: '5.8 / day',
        teamScore: 76,
        p50Raw: '1.6 / day',
        p50Score: 48,
        p90Raw: '9.4 / day',
        p90Score: 90,
        recommendation: 'Generate audit evidence asynchronously after merge.',
      },
      recoveryTime: {
        metric: 'Recovery Time',
        shortLabel: 'Recovery Time',
        directionHint: 'lower is better',
        teamRaw: '5m 50s',
        teamScore: 84,
        p50Raw: '31m 00s',
        p50Score: 44,
        p90Raw: '3m 45s',
        p90Score: 91,
        recommendation: 'Keep prior container digests warm for instant rollback.',
      },
    },
  },
  'ai-ml-infra': {
    id: 'ai-ml-infra',
    label: 'AI / ML Platform',
    description: 'Python/CUDA containers, model evals, and large wheels.',
    sampleSize: '230 AI infra orgs',
    axes: {
      buildDuration: {
        metric: 'Build Duration',
        shortLabel: 'Build Duration',
        directionHint: 'lower is better',
        teamRaw: '4m 18s',
        teamScore: 58,
        p50Raw: '9m 40s',
        p50Score: 42,
        p90Raw: '2m 10s',
        p90Score: 86,
        recommendation: 'Mount Zstd BuildKit caches for PyTorch/CUDA layers.',
      },
      queueWaitTime: {
        metric: 'Queue Wait Time',
        shortLabel: 'Queue Wait',
        directionHint: 'lower is better',
        teamRaw: '4.8s',
        teamScore: 88,
        p50Raw: '1m 18s',
        p50Score: 45,
        p90Raw: '4.5s',
        p90Score: 90,
        recommendation: 'Separate CPU lint checks from GPU evaluation queues.',
      },
      testSpeed: {
        metric: 'Test Speed',
        shortLabel: 'Test Speed',
        directionHint: 'lower is better',
        teamRaw: '2m 25s',
        teamScore: 74,
        p50Raw: '6m 45s',
        p50Score: 48,
        p90Raw: '1m 35s',
        p90Score: 87,
        recommendation: 'Use mock embeddings on PRs and full evals post-merge.',
      },
      cacheHitRate: {
        metric: 'Cache Hit Rate',
        shortLabel: 'Cache Hit Rate',
        directionHint: 'higher is better',
        teamRaw: '78.6%',
        teamScore: 66,
        p50Raw: '52.0%',
        p50Score: 49,
        p90Raw: '91.5%',
        p90Score: 89,
        recommendation: 'Cache uv lockfiles so native wheels are not rebuilt.',
      },
      deploymentFrequency: {
        metric: 'Deployment Frequency',
        shortLabel: 'Deploy Freq',
        directionHint: 'higher is better',
        teamRaw: '8.4 / day',
        teamScore: 82,
        p50Raw: '2.3 / day',
        p50Score: 51,
        p90Raw: '12.0 / day',
        p90Score: 92,
        recommendation: 'Hot-swap model manifests without container rebuilds.',
      },
      recoveryTime: {
        metric: 'Recovery Time',
        shortLabel: 'Recovery Time',
        directionHint: 'lower is better',
        teamRaw: '8m 10s',
        teamScore: 77,
        p50Raw: '27m 00s',
        p50Score: 47,
        p90Raw: '4m 50s',
        p90Score: 88,
        recommendation: 'Canary-route 5% traffic before draining old models.',
      },
    },
  },
  'enterprise-monorepo': {
    id: 'enterprise-monorepo',
    label: 'Enterprise Monorepo',
    description: '100+ packages using affected-graph remote caching.',
    sampleSize: '140 enterprise orgs',
    axes: {
      buildDuration: {
        metric: 'Build Duration',
        shortLabel: 'Build Duration',
        directionHint: 'lower is better',
        teamRaw: '1m 24s',
        teamScore: 85,
        p50Raw: '11m 20s',
        p50Score: 41,
        p90Raw: '1m 15s',
        p90Score: 89,
        recommendation: 'Skip heavy build graphs on docs-only pull requests.',
      },
      queueWaitTime: {
        metric: 'Queue Wait Time',
        shortLabel: 'Queue Wait',
        directionHint: 'lower is better',
        teamRaw: '6.2s',
        teamScore: 79,
        p50Raw: '1m 45s',
        p50Score: 39,
        p90Raw: '3.2s',
        p90Score: 91,
        recommendation: 'Increase Auto-Scale step to +240 runners before freezes.',
      },
      testSpeed: {
        metric: 'Test Speed',
        shortLabel: 'Test Speed',
        directionHint: 'lower is better',
        teamRaw: '3m 40s',
        teamScore: 61,
        p50Raw: '12m 10s',
        p50Score: 38,
        p90Raw: '1m 50s',
        p90Score: 86,
        recommendation: 'Filter tests by affected packages to skip idle shards.',
      },
      cacheHitRate: {
        metric: 'Cache Hit Rate',
        shortLabel: 'Cache Hit Rate',
        directionHint: 'higher is better',
        teamRaw: '96.1%',
        teamScore: 94,
        p50Raw: '61.5%',
        p50Score: 55,
        p90Raw: '95.0%',
        p90Score: 92,
        recommendation: 'Strip volatile timestamps from Turborepo input hashes.',
      },
      deploymentFrequency: {
        metric: 'Deployment Frequency',
        shortLabel: 'Deploy Freq',
        directionHint: 'higher is better',
        teamRaw: '21.5 / day',
        teamScore: 92,
        p50Raw: '4.8 / day',
        p50Score: 52,
        p90Raw: '24.0 / day',
        p90Score: 95,
        recommendation: 'Decouple shared UI releases from canary promotions.',
      },
      recoveryTime: {
        metric: 'Recovery Time',
        shortLabel: 'Recovery Time',
        directionHint: 'lower is better',
        teamRaw: '14m 15s',
        teamScore: 59,
        p50Raw: '39m 00s',
        p50Score: 40,
        p90Raw: '5m 30s',
        p90Score: 87,
        recommendation: 'Pre-compute atomic revert commits per service.',
      },
    },
  },
};

export const BENCHMARK_AXIS_ORDER: BenchmarkAxisKey[] = [
  'buildDuration',
  'queueWaitTime',
  'testSpeed',
  'cacheHitRate',
  'deploymentFrequency',
  'recoveryTime',
];

export function normalizeMetricScore(
  rawValue: number,
  bestBound: number,
  worstBound: number,
  higherIsBetter: boolean
): number {
  if (bestBound === worstBound) return 100;
  const ratio = higherIsBetter
    ? (rawValue - worstBound) / (bestBound - worstBound)
    : (worstBound - rawValue) / (worstBound - bestBound);
  return Math.max(0, Math.min(100, Math.round(ratio * 100)));
}

export interface BenchmarkOptimizationOptions {
  appliedFixCount?: number;
  cacheFixApplied?: boolean;
}

export interface PipelineBenchmarkReport {
  cohort: CohortProfile;
  baseline: BenchmarkBaseline;
  baselineLabel: string;
  teamCompositeScore: number;
  cohortCompositeScore: number;
  compositeDelta: number;
  axes: BenchmarkAxisPoint[];
  topBottlenecks: BenchmarkBottleneckCallout[];
  appliedOptimizationCount: number;
}

export function getPipelineBenchmarkReport(
  cohortId: BenchmarkCohortId,
  baseline: BenchmarkBaseline = 'p50',
  options?: BenchmarkOptimizationOptions
): PipelineBenchmarkReport {
  const cohort = BENCHMARK_COHORTS[cohortId];
  const appliedFixCount = Math.max(0, options?.appliedFixCount ?? 0);
  const cacheFixApplied = Boolean(options?.cacheFixApplied);

  const axes: BenchmarkAxisPoint[] = BENCHMARK_AXIS_ORDER.map((axisKey) => {
    const item = cohort.axes[axisKey];
    const cohortScore = baseline === 'p90' ? item.p90Score : item.p50Score;
    const cohortRaw = baseline === 'p90' ? item.p90Raw : item.p50Raw;

    let teamScore = item.teamScore;
    let teamRaw = item.teamRaw;

    if (appliedFixCount > 0 || cacheFixApplied) {
      if (axisKey === 'buildDuration') {
        const boost = Math.min(12, appliedFixCount * 2 + (cacheFixApplied ? 5 : 0));
        teamScore = Math.min(99, item.teamScore + boost);
        if (cacheFixApplied && cohortId === 'ai-ml-infra') teamRaw = '1m 52s';
        else if (cacheFixApplied && cohortId === 'saas-growth') teamRaw = '31s';
      } else if (axisKey === 'cacheHitRate') {
        const boost = cacheFixApplied ? Math.min(15, 4 + appliedFixCount * 2) : appliedFixCount;
        teamScore = Math.min(99, item.teamScore + boost);
        if (cacheFixApplied) teamRaw = '99.2%';
      } else if (axisKey === 'testSpeed') {
        const boost = Math.min(18, appliedFixCount * 3);
        teamScore = Math.min(97, item.teamScore + boost);
        if (appliedFixCount >= 3 && cohortId === 'saas-growth') teamRaw = '44s';
      }
    }

    return {
      axisKey,
      metric: item.metric,
      shortLabel: item.shortLabel,
      teamScore,
      cohortScore,
      teamRaw,
      cohortRaw,
      gapPoints: teamScore - cohortScore,
      directionHint: item.directionHint,
      recommendation: item.recommendation,
    };
  });

  const teamCompositeScore = Math.round(
    axes.reduce((sum, a) => sum + a.teamScore, 0) / axes.length
  );
  const cohortCompositeScore = Math.round(
    axes.reduce((sum, a) => sum + a.cohortScore, 0) / axes.length
  );

  // Rank bottlenecks by lowest gap against baseline first, then lowest absolute team score
  const rankedForBottlenecks = [...axes]
    .sort((a, b) => a.gapPoints - b.gapPoints || a.teamScore - b.teamScore)
    .slice(0, 3)
    .map((axis): BenchmarkBottleneckCallout => {
      const severity: BenchmarkBottleneckCallout['severity'] =
        axis.teamScore < 65 || axis.gapPoints <= -15
          ? 'critical'
          : axis.teamScore < 80 || axis.gapPoints < 0
          ? 'moderate'
          : 'watch';

      return {
        axisKey: axis.axisKey,
        metric: axis.metric,
        teamScore: axis.teamScore,
        cohortScore: axis.cohortScore,
        gapPoints: axis.gapPoints,
        teamRaw: axis.teamRaw,
        cohortRaw: axis.cohortRaw,
        severity,
        recommendation: axis.recommendation,
      };
    });

  return {
    cohort,
    baseline,
    baselineLabel: baseline === 'p90' ? 'Top 10% Elite (P90)' : 'Industry Median (P50)',
    teamCompositeScore,
    cohortCompositeScore,
    compositeDelta: teamCompositeScore - cohortCompositeScore,
    axes,
    topBottlenecks: rankedForBottlenecks,
    appliedOptimizationCount: appliedFixCount,
  };
}

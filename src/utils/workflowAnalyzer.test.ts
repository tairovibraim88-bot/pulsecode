import test from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME_STORAGE_KEY,
  getInitialDarkMode,
  persistThemeMode,
  analyzeWorkflowConfig,
  validateRepoSlug,
  buildRepoPipeline,
  getRepoBuildTrend30Days,
  computeStageLatencyBars,
  estimatePerRunCostUsd,
  PIPELINE_PRESETS,
} from './workflowAnalyzer';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

test('theme preference resolves from storage and persists updates', () => {
  const emptyStorage = createMemoryStorage();
  assert.equal(getInitialDarkMode(emptyStorage, false), false);
  assert.equal(getInitialDarkMode(emptyStorage, true), true);

  assert.equal(persistThemeMode(true, emptyStorage), 'dark');
  assert.equal(emptyStorage.getItem(THEME_STORAGE_KEY), 'dark');
  assert.equal(getInitialDarkMode(emptyStorage, false), true);

  assert.equal(persistThemeMode(false, emptyStorage), 'light');
  assert.equal(emptyStorage.getItem(THEME_STORAGE_KEY), 'light');
  assert.equal(getInitialDarkMode(emptyStorage, true), false);
});

test('analyzeWorkflowConfig detects bottlenecks, line numbers, cost savings, and 464s -> 68s baseline', () => {
  assert.equal(PIPELINE_PRESETS.length, 4);
  const result = analyzeWorkflowConfig(PIPELINE_PRESETS[0].yaml);
  assert.equal(result.pipelineName, 'Production CI');
  assert.equal(result.detectedFormat, 'github-actions');
  assert.deepEqual(result.parsedJobs, ['build_and_test']);
  assert.equal(result.baselineDurationSeconds, 464);
  assert.equal(result.optimizedDurationSeconds, 68);
  assert.ok(result.findings.length >= 5);
  assert.ok(result.timeSavedSeconds > 0);
  assert.ok(result.monthlyCostSavedUsd > 0);
  assert.ok(result.optimizedYaml.includes('pulse-arm64-16x'));
  assert.ok(result.optimizedYaml.includes('cancel-in-progress: true'));
  assert.ok(result.findings.every((f) => f.lineNumber >= 1 && f.diffLines.length > 0));
  assert.ok(result.reductionPercent > 0 && result.reductionPercent < 100);
});

test('analyzeWorkflowConfig parses GitLab CI YAML with GIT_DEPTH, needs chains, and docker --no-cache', () => {
  const gitlabPreset = PIPELINE_PRESETS.find((p) => p.id === 'docker-multistage');
  assert.ok(gitlabPreset);
  const result = analyzeWorkflowConfig(gitlabPreset.yaml);
  assert.equal(result.detectedFormat, 'gitlab-ci');
  assert.ok(result.parsedJobs.includes('build_container'));
  assert.ok(result.parsedJobs.includes('smoke_test'));
  assert.ok(result.findings.some((f) => f.id === 'full-git-clone'));
  assert.ok(result.findings.some((f) => f.id === 'uncached-docker'));
  assert.ok(result.findings.some((f) => f.id === 'serial-tests'));
  assert.ok(result.optimizedYaml.includes('interruptible: true'));
  assert.ok(result.optimizedYaml.includes('GIT_DEPTH: "1"'));
});

test('analyzeWorkflowConfig rejects empty workflow text', () => {
  assert.throws(() => analyzeWorkflowConfig('   '), /Please provide a workflow YAML/);
});

test('validateRepoSlug normalizes GitHub, GitLab, and Bitbucket URLs and rejects invalid formats', () => {
  assert.deepEqual(validateRepoSlug('https://github.com/vercel/next.js.git'), {
    valid: true,
    normalized: 'vercel/next.js',
  });
  assert.deepEqual(validateRepoSlug('https://gitlab.com/acme-infra/k8s-deployer.git'), {
    valid: true,
    normalized: 'acme-infra/k8s-deployer',
  });
  assert.deepEqual(validateRepoSlug('https://bitbucket.org/fintech-core/ledger-service'), {
    valid: true,
    normalized: 'fintech-core/ledger-service',
  });
  const invalid = validateRepoSlug('not-a-repo');
  assert.equal(invalid.valid, false);
  assert.ok(invalid.error);
});

test('buildRepoPipeline generates branch-specific stages, preview URLs, and provider metadata', () => {
  const pipeline = buildRepoPipeline('acme/cloud-runner', 'gitlab');
  assert.equal(pipeline.slug, 'acme/cloud-runner');
  assert.equal(pipeline.provider, 'gitlab');
  assert.equal(pipeline.providerLabel, 'GitLab');
  assert.equal(pipeline.stagesByBranch.main.length, 5);
  assert.equal(pipeline.stagesByBranch['feat/edge-cache'][4].name, 'Preview Deploy');
  assert.match(pipeline.stagesByBranch.main[4].environmentUrl || '', /cloud-runner\.pulsecode\.app/);
});

test('getRepoBuildTrend30Days produces 30 daily points with consistent success and failure rates', () => {
  const trend = getRepoBuildTrend30Days('acme/web-platform', 'main');
  assert.equal(trend.points.length, 30);
  assert.ok(trend.totalBuilds > 0);
  assert.ok(trend.avgSuccessRate > 0 && trend.avgSuccessRate <= 100);
  for (const pt of trend.points) {
    assert.equal(pt.successRate + pt.failureRate, 100);
    assert.equal(pt.passedRuns + pt.failedRuns, pt.totalRuns);
  }
});

test('computeStageLatencyBars normalizes baseline and optimized bars accurately', () => {
  const bars = computeStageLatencyBars([
    { id: 'deps', label: 'Dependency Cache', baselineSeconds: 20, optimizedSeconds: 4 },
    { id: 'e2e', label: 'Sharded E2E Tests', baselineSeconds: 50, optimizedSeconds: 15 },
  ]);
  assert.equal(bars.length, 2);
  assert.equal(bars[1].baselineWidthPct, 100);
  assert.equal(bars[0].baselineWidthPct, 40);
  assert.equal(bars[1].savedSeconds, 35);
  assert.equal(bars[1].reductionPct, 70);
  assert.deepEqual(computeStageLatencyBars([]), []);
});

test('estimatePerRunCostUsd computes $0.42/run at 464s and drops to $0.06/run at 68s', () => {
  assert.equal(estimatePerRunCostUsd(464), 0.42);
  assert.equal(estimatePerRunCostUsd(68), 0.06);
  assert.equal(estimatePerRunCostUsd(0), 0);
});

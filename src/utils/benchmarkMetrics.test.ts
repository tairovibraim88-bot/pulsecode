import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BENCHMARK_AXIS_ORDER,
  BENCHMARK_COHORTS,
  getPipelineBenchmarkReport,
  normalizeMetricScore,
  type BenchmarkCohortId,
} from './benchmarkMetrics';

test('normalizeMetricScore clamps between 0 and 100 for both lower-is-better and higher-is-better metrics', () => {
  // Higher is better (cache hit rate)
  assert.equal(normalizeMetricScore(98, 100, 40, true), 97);
  assert.equal(normalizeMetricScore(120, 100, 40, true), 100);
  assert.equal(normalizeMetricScore(20, 100, 40, true), 0);

  // Lower is better (build duration in seconds)
  assert.equal(normalizeMetricScore(30, 30, 300, false), 100);
  assert.equal(normalizeMetricScore(300, 30, 300, false), 0);
  assert.equal(normalizeMetricScore(165, 30, 300, false), 50);
});

test('getPipelineBenchmarkReport returns all 6 normalized axes, cohort comparisons, and ranked bottleneck callouts', () => {
  const cohortIds = Object.keys(BENCHMARK_COHORTS) as BenchmarkCohortId[];
  assert.equal(cohortIds.length, 4);

  for (const cohortId of cohortIds) {
    const reportP50 = getPipelineBenchmarkReport(cohortId, 'p50');
    const reportP90 = getPipelineBenchmarkReport(cohortId, 'p90');

    assert.equal(reportP50.axes.length, 6);
    assert.deepEqual(
      reportP50.axes.map((a) => a.axisKey),
      BENCHMARK_AXIS_ORDER
    );

    for (const axis of reportP50.axes) {
      assert.ok(axis.teamScore >= 0 && axis.teamScore <= 100);
      assert.ok(axis.cohortScore >= 0 && axis.cohortScore <= 100);
      assert.ok(axis.teamRaw.length > 0 && axis.cohortRaw.length > 0);
    }

    assert.equal(reportP50.topBottlenecks.length, 3);
    assert.equal(reportP90.topBottlenecks.length, 3);
    // P90 baseline should have a higher cohort composite score than P50
    assert.ok(reportP90.cohortCompositeScore > reportP50.cohortCompositeScore);
  }
});

test('getPipelineBenchmarkReport boosts composite score when cache/YAML fixes are applied', () => {
  const base = getPipelineBenchmarkReport('ai-ml-infra', 'p50');
  const boosted = getPipelineBenchmarkReport('ai-ml-infra', 'p50', {
    appliedFixCount: 3,
    cacheFixApplied: true,
  });
  assert.ok(boosted.teamCompositeScore > base.teamCompositeScore);
  assert.equal(boosted.appliedOptimizationCount, 3);
});

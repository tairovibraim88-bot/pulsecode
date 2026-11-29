import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getResourceUtilizationData,
  filterLogEvents,
  splitLogMessageForHighlight,
  DEFAULT_AUTO_SCALE_POLICY,
  evaluateAutoScalePolicy,
  serializeLogsToJson,
  calculateComputeCostEstimate,
  createBuildLogSequence,
  INITIAL_LOG_STREAM,
} from './telemetry';

test('getResourceUtilizationData computes peak and average CPU/memory accurately', () => {
  const summary1h = getResourceUtilizationData('1h');
  assert.equal(summary1h.points.length, 7);
  assert.equal(summary1h.peakCpu, 91);
  assert.equal(summary1h.peakMemory, 82);
  assert.ok(summary1h.avgCpu > 0 && summary1h.avgCpu <= summary1h.peakCpu);

  const summary24h = getResourceUtilizationData('24h');
  assert.equal(summary24h.peakCpu, 94);
  assert.equal(summary24h.peakMemory, 86);
});

test('filterLogEvents filters by level and search query and highlights matches', () => {
  assert.equal(filterLogEvents(INITIAL_LOG_STREAM, 'all').length, INITIAL_LOG_STREAM.length);
  assert.equal(filterLogEvents(INITIAL_LOG_STREAM, 'warning').length, 2);
  assert.equal(filterLogEvents(INITIAL_LOG_STREAM, 'error').length, 0);

  const cacheHits = filterLogEvents(INITIAL_LOG_STREAM, 'all', 'PulseCache');
  assert.equal(cacheHits.length, 1);
  assert.equal(cacheHits[0].stage, 'cache');

  const warnReact = filterLogEvents(INITIAL_LOG_STREAM, 'warning', 'react');
  assert.equal(warnReact.length, 1);
  assert.equal(warnReact[0].stage, 'lint');

  const failLogs = createBuildLogSequence('failure', 100);
  assert.equal(filterLogEvents(failLogs, 'error').length, 2);
  assert.equal(filterLogEvents(failLogs, 'warning').length, 1);
  assert.equal(filterLogEvents(failLogs, 'info').length, 1);

  const segments = splitLogMessageForHighlight('PulseCache hit 98.4% (cache ready)', 'cache');
  assert.equal(segments.filter((s) => s.match).length, 2);
  assert.equal(segments.map((s) => s.text).join(''), 'PulseCache hit 98.4% (cache ready)');
});

test('evaluateAutoScalePolicy evaluates thresholds and respects enabled state', () => {
  const triggered = evaluateAutoScalePolicy(DEFAULT_AUTO_SCALE_POLICY, 91, 70, 12, 1420);
  assert.equal(triggered.status, 'triggered');
  assert.equal(triggered.recommendedRunners, 1540);

  const standby = evaluateAutoScalePolicy(DEFAULT_AUTO_SCALE_POLICY, 54, 60, 8, 1420);
  assert.equal(standby.status, 'standby');
  assert.equal(standby.recommendedRunners, 1420);

  const disabled = evaluateAutoScalePolicy(
    { ...DEFAULT_AUTO_SCALE_POLICY, enabled: false },
    95,
    95,
    50,
    1420
  );
  assert.equal(disabled.status, 'disabled');
});

test('serializeLogsToJson formats filtered logs with metadata', () => {
  const filtered = filterLogEvents(INITIAL_LOG_STREAM, 'warning');
  const raw = serializeLogsToJson(filtered, { levelFilter: 'warning', searchQuery: '' });
  const parsed = JSON.parse(raw);
  assert.equal(parsed.totalEntries, 2);
  assert.equal(parsed.filter.level, 'warning');
  assert.equal(parsed.entries.length, 2);
});

test('calculateComputeCostEstimate computes monthly costs across Hobby, Pro, and Enterprise plans', () => {
  const hobby = calculateComputeCostEstimate({
    plan: 'hobby',
    monthlyBuilds: 1000,
    avgMinutesPerBuild: 3,
    cpuUtilizationPercent: 70,
    memoryUtilizationPercent: 65,
  });
  assert.equal(hobby.totalComputeMinutes, 3000);
  assert.equal(hobby.billableOverageMinutes, 2500);
  assert.ok(hobby.estimatedMonthlyTotalUsd > 0);

  const pro = calculateComputeCostEstimate({
    plan: 'pro',
    monthlyBuilds: 1000,
    avgMinutesPerBuild: 3,
    cpuUtilizationPercent: 70,
    memoryUtilizationPercent: 65,
  });
  assert.equal(pro.baseSubscriptionUsd, 39);
  assert.equal(pro.billableOverageMinutes, 0);
  assert.equal(pro.estimatedMonthlyTotalUsd, 39);

  const enterprise = calculateComputeCostEstimate({
    plan: 'enterprise',
    monthlyBuilds: 6000,
    avgMinutesPerBuild: 4,
    cpuUtilizationPercent: 85,
    memoryUtilizationPercent: 80,
  });
  assert.equal(enterprise.baseSubscriptionUsd, 159);
  assert.equal(enterprise.includedMinutes, null);
  assert.ok(enterprise.estimatedMonthlyTotalUsd >= 159);
});

import { getRegionalLatencySnapshot, createCacheHitLogEntry } from './telemetry';

test('getRegionalLatencySnapshot escalates under spike and stabilizes after auto-scale', () => {
  const nominal = getRegionalLatencySnapshot('nominal', 1420);
  const spike = getRegionalLatencySnapshot('spike', 1420);
  const stabilized = getRegionalLatencySnapshot('stabilized', 1660);

  assert.equal(nominal.length, 4);
  assert.ok(spike[0].queueLatencyMs > nominal[0].queueLatencyMs * 2);
  assert.equal(spike[0].status, 'elevated');
  assert.ok(stabilized[0].queueLatencyMs <= nominal[0].queueLatencyMs);
  assert.equal(stabilized[0].status, 'stabilized');
});

test('createCacheHitLogEntry emits CACHE HIT entry with 464s -> 68s telemetry', () => {
  const entry = createCacheHitLogEntry(12345);
  assert.equal(entry.id, 'cache-hit-12345');
  assert.equal(entry.level, 'info');
  assert.equal(entry.stage, 'cache');
  assert.match(entry.message, /CACHE HIT/);
  assert.match(entry.message, /464s -> 68s/);
});

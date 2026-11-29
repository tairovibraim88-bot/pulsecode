import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeWorkflowConfig, PIPELINE_PRESETS } from './workflowAnalyzer';
import { buildBottleneckPdfBytes } from './pdfReport';

test('buildBottleneckPdfBytes emits a valid PDF 1.4 document with analysis content', () => {
  const analysis = analyzeWorkflowConfig(PIPELINE_PRESETS[0].yaml);
  const bytes = buildBottleneckPdfBytes(analysis, {
    appliedFixIds: [analysis.findings[0].id],
    generatedAt: '2026-11-26',
  });

  const text = new TextDecoder().decode(bytes);
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.ok(text.includes('xref'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));
  assert.ok(text.includes('PulseCode CI/CD Bottleneck Analysis Report'));
  assert.ok(text.includes(analysis.pipelineName));
  assert.ok(text.includes('[APPLIED]'));
  assert.ok(text.includes(analysis.findings[0].title));
});

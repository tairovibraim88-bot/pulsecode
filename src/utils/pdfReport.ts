import type { BottleneckAnalysisResult } from './workflowAnalyzer';

function escapePdfText(input: string): string {
  return input
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLine(text: string, maxChars = 84): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface ReportExportOptions {
  appliedFixIds?: string[];
  generatedAt?: string;
}

export function buildBottleneckPdfBytes(
  analysis: BottleneckAnalysisResult,
  options: ReportExportOptions = {}
): Uint8Array {
  const appliedFixIds = options.appliedFixIds ?? [];
  const generatedAt = options.generatedAt ?? new Date().toISOString().slice(0, 10);

  const savedFromApplied = analysis.findings
    .filter((f) => appliedFixIds.includes(f.id))
    .reduce((sum, f) => sum + f.timeWastedSeconds, 0);

  const simulatedDuration = Math.max(
    analysis.optimizedDurationSeconds,
    analysis.baselineDurationSeconds - savedFromApplied
  );

  const pdfLines: Array<{ text: string; size: number; bold?: boolean; gapAfter?: number }> = [
    { text: 'PulseCode CI/CD Bottleneck Analysis Report', size: 16, bold: true, gapAfter: 6 },
    {
      text: `Pipeline: ${analysis.pipelineName}   |   Generated: ${generatedAt}`,
      size: 10,
      gapAfter: 12,
    },
    {
      text: `Baseline Duration: ${analysis.baselineDurationSeconds}s   |   Projected Duration: ${analysis.optimizedDurationSeconds}s   |   Potential Speedup: -${analysis.reductionPercent}%`,
      size: 10,
      bold: true,
      gapAfter: 4,
    },
  ];

  if (appliedFixIds.length > 0) {
    pdfLines.push({
      text: `Simulated Duration (${appliedFixIds.length} fixes applied): ${simulatedDuration}s`,
      size: 10,
      gapAfter: 14,
    });
  } else {
    pdfLines.push({
      text: `Detected Bottlenecks: ${analysis.findings.length} (${analysis.timeSavedSeconds}s recoverable per run)`,
      size: 10,
      gapAfter: 14,
    });
  }

  analysis.findings.forEach((finding, index) => {
    const appliedTag = appliedFixIds.includes(finding.id) ? ' [APPLIED]' : '';
    pdfLines.push({
      text: `${index + 1}. ${finding.title} (${finding.severity.toUpperCase()}, +${finding.timeWastedSeconds}s)${appliedTag}`,
      size: 11,
      bold: true,
      gapAfter: 3,
    });

    for (const line of wrapLine(`Cause: ${finding.summary}`, 88)) {
      pdfLines.push({ text: line, size: 9, gapAfter: 2 });
    }
    for (const line of wrapLine(`Recommendation: ${finding.recommendation}`, 88)) {
      pdfLines.push({ text: line, size: 9, gapAfter: 2 });
    }
    for (const patchLine of finding.patchSnippet.split('\n')) {
      pdfLines.push({ text: `  > ${patchLine}`, size: 9, gapAfter: 2 });
    }
    pdfLines.push({ text: '', size: 8, gapAfter: 6 });
  });

  // Render content stream starting near top of US Letter (612 x 792 pt)
  const ops: string[] = ['BT'];
  let y = 748;
  for (const item of pdfLines) {
    if (y < 52) break;
    if (item.text) {
      const fontRef = item.bold ? '/F2' : '/F1';
      ops.push(`${fontRef} ${item.size} Tf`);
      ops.push(`1 0 0 1 48 ${y} Tm`);
      ops.push(`(${escapePdfText(item.text)}) Tj`);
    }
    y -= item.size + (item.gapAfter ?? 3);
  }
  ops.push('ET');
  const streamContent = ops.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new TextEncoder().encode(pdf);
}

export function triggerBottleneckPdfDownload(
  analysis: BottleneckAnalysisResult,
  options: ReportExportOptions = {}
): string {
  const bytes = buildBottleneckPdfBytes(analysis, options);
  const safeSlug = analysis.pipelineName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'pipeline';
  const filename = `pulsecode-${safeSlug}-bottleneck-report.pdf`;

  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}

export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'pulsecode-theme';

export function getInitialDarkMode(
  storage?: Pick<Storage, 'getItem'> | null,
  prefersDark = false
): boolean {
  try {
    const saved = storage?.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore storage access errors
  }
  return prefersDark;
}

export function persistThemeMode(
  isDark: boolean,
  storage?: Pick<Storage, 'setItem'> | null
): ThemeMode {
  const mode: ThemeMode = isDark ? 'dark' : 'light';
  try {
    storage?.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage access errors
  }
  return mode;
}

export type WorkflowFormat = 'github-actions' | 'gitlab-ci' | 'generic';

export interface DiffLine {
  type: 'context' | 'remove' | 'add';
  text: string;
}

export interface BottleneckFinding {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium';
  stage: string;
  jobName: string;
  lineNumber: number;
  category: 'caching' | 'checkout' | 'parallelism' | 'docker' | 'runner' | 'concurrency';
  timeWastedSeconds: number;
  monthlyCostSavedUsd: number;
  summary: string;
  recommendation: string;
  patchSnippet: string;
  diffLines: DiffLine[];
}

export interface BottleneckAnalysisResult {
  pipelineName: string;
  detectedFormat: WorkflowFormat;
  formatLabel: string;
  parsedJobs: string[];
  baselineDurationSeconds: number;
  optimizedDurationSeconds: number;
  timeSavedSeconds: number;
  reductionPercent: number;
  estimatedMonthlyCostBeforeUsd: number;
  estimatedMonthlyCostAfterUsd: number;
  monthlyCostSavedUsd: number;
  optimizedYaml: string;
  findings: BottleneckFinding[];
}

export interface PipelinePreset {
  id: string;
  label: string;
  filename: string;
  repo: string;
  yaml: string;
}

export const PIPELINE_PRESETS: PipelinePreset[] = [
  {
    id: 'monorepo-next',
    label: 'Next.js Monorepo',
    filename: '.github/workflows/ci.yml',
    repo: 'acme/web-monorepo',
    yaml: `name: Production CI
on: [push, pull_request]
jobs:
  build_and_test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - run: npm install
      - run: npm run lint && npm run typecheck
      - run: npm run test:e2e -- --workers=1
      - run: docker build -t app:latest .`,
  },
  {
    id: 'docker-multistage',
    label: 'Docker Multi-Stage',
    filename: '.gitlab-ci.yml',
    repo: 'acme-infra/edge-gateway',
    yaml: `stages:
  - prepare
  - build
  - verify
variables:
  GIT_DEPTH: "0"
build_container:
  stage: build
  image: docker:latest
  needs: [prepare]
  script:
    - docker build --no-cache -t registry.acme.dev/edge:latest .
    - docker push registry.acme.dev/edge:latest
smoke_test:
  stage: verify
  needs: [build_container]
  script:
    - npm ci
    - npm run test:e2e -- --workers=1`,
  },
  {
    id: 'python-ml',
    label: 'Python / PyTorch',
    filename: '.github/workflows/ml-verify.yml',
    repo: 'acme/inference-worker',
    yaml: `name: PyTorch Inference CI
on: [pull_request]
jobs:
  verify_model:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - run: pip install -r requirements.txt
      - run: pytest tests/integration
      - run: docker build -t torch-worker:latest .`,
  },
  {
    id: 'rust-api',
    label: 'Rust Cargo',
    filename: '.github/workflows/cargo.yml',
    repo: 'acme/billing-core',
    yaml: `name: Core API Pipeline
on: [push]
jobs:
  cargo_pipeline:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: cargo build --release
      - run: cargo test -- --test-threads=1
      - run: trivy image billing-core:latest`,
  },
];

const MONTHLY_RUNS_BENCHMARK = 2500;
const LEGACY_RATE_PER_MINUTE_USD = 0.008;

function secondsToMonthlyCostUsd(seconds: number): number {
  return Math.round(((seconds / 60) * MONTHLY_RUNS_BENCHMARK * LEGACY_RATE_PER_MINUTE_USD) * 100) / 100;
}

export function detectWorkflowFormat(rawConfig: string): WorkflowFormat {
  const lower = rawConfig.toLowerCase();
  if (
    /^\s*(jobs:|on:|runs-on:|uses:\s*actions\/)/m.test(lower) ||
    lower.includes('ubuntu-latest') ||
    lower.includes('actions/checkout')
  ) {
    return 'github-actions';
  }
  if (
    /^\s*(stages:|script:|before_script:|image:|git_depth)/m.test(lower) ||
    /needs:\s*\[/m.test(lower)
  ) {
    return 'gitlab-ci';
  }
  return 'generic';
}

interface ParsedWorkflowLine {
  lineNumber: number;
  raw: string;
  trimmed: string;
  indent: number;
}

function findMatchingLine(
  lines: ParsedWorkflowLine[],
  matcher: (line: ParsedWorkflowLine) => boolean,
  fallback = 1
): number {
  const hit = lines.find(matcher);
  return hit ? hit.lineNumber : fallback;
}

function extractParsedJobs(
  lines: ParsedWorkflowLine[],
  format: WorkflowFormat
): { jobNames: string[]; lineToJob: Map<number, string> } {
  const jobNames: string[] = [];
  const lineToJob = new Map<number, string>();
  let currentJob = format === 'gitlab-ci' ? 'pipeline_stage' : 'build_and_test';

  if (format === 'gitlab-ci') {
    const reservedTopKeys = new Set([
      'stages',
      'variables',
      'default',
      'workflow',
      'cache',
      'include',
      'services',
      'before_script',
      'after_script',
    ]);
    for (const line of lines) {
      if (line.indent === 0 && /^[a-zA-Z0-9._-]+:\s*(#.*)?$/.test(line.trimmed)) {
        const key = line.trimmed.split(':')[0].trim();
        if (!reservedTopKeys.has(key) && !key.startsWith('.')) {
          currentJob = key;
          if (!jobNames.includes(key)) jobNames.push(key);
        }
      }
      lineToJob.set(line.lineNumber, currentJob);
    }
  } else {
    let inJobsBlock = false;
    let jobIndent: number | null = null;
    for (const line of lines) {
      if (!line.trimmed || line.trimmed.startsWith('#')) {
        lineToJob.set(line.lineNumber, currentJob);
        continue;
      }
      if (line.indent === 0 && /^jobs:\s*$/.test(line.trimmed)) {
        inJobsBlock = true;
        lineToJob.set(line.lineNumber, currentJob);
        continue;
      }
      if (inJobsBlock) {
        if (line.indent === 0 && /^[a-zA-Z0-9_-]+:/.test(line.trimmed)) {
          inJobsBlock = false;
        } else if (
          /^[a-zA-Z0-9_-]+:\s*(#.*)?$/.test(line.trimmed) &&
          (jobIndent === null || line.indent === jobIndent)
        ) {
          jobIndent = line.indent;
          const job = line.trimmed.split(':')[0].trim();
          currentJob = job;
          if (!jobNames.includes(job)) jobNames.push(job);
        }
      }
      lineToJob.set(line.lineNumber, currentJob);
    }
  }

  return {
    jobNames: jobNames.length > 0 ? jobNames : [currentJob],
    lineToJob,
  };
}

function buildOptimizedYaml(
  rawConfig: string,
  format: WorkflowFormat,
  pipelineName: string,
  findings: BottleneckFinding[]
): string {
  const hasId = (id: string) => findings.some((f) => f.id === id);

  if (format === 'gitlab-ci') {
    const out: string[] = [];
    const lines = rawConfig.split(/\r?\n/);
    const needsInterruptible = hasId('missing-concurrency');
    const needsCacheBlock = hasId('uncached-deps');

    if (needsInterruptible && !/interruptible:/i.test(rawConfig)) {
      out.push('default:');
      out.push('  interruptible: true');
    }

    for (let i = 0; i < lines.length; i += 1) {
      let line = lines[i];
      if (/git_depth:\s*["']?0["']?/i.test(line)) {
        line = line.replace(/git_depth:\s*["']?0["']?/i, 'GIT_DEPTH: "1"');
      }
      if (/image:\s*docker:latest/i.test(line)) {
        line = line.replace(/docker:latest/i, 'docker:27.3-dind');
      }
      if (/--workers=1/i.test(line)) {
        line = line.replace(/--workers=1/i, '--workers=8');
      }
      if (/docker build\b/i.test(line)) {
        line = line
          .replace(/--no-cache\s*/i, '')
          .replace(
            /docker build\b/i,
            'docker buildx build --cache-from=type=pulse,scope=$CI_PROJECT_NAME --cache-to=type=pulse,mode=max'
          )
          .replace(/:latest\b/g, ':$CI_COMMIT_SHORT_SHA');
      }
      out.push(line);
      if (needsCacheBlock && /^\s*script:\s*$/i.test(line)) {
        const indent = line.match(/^(\s*)/)?.[1] ?? '  ';
        out.splice(
          out.length - 1,
          0,
          `${indent}cache:`,
          `${indent}  key: $CI_COMMIT_REF_SLUG-deps`,
          `${indent}  paths: [node_modules/, .npm/]`
        );
      }
    }
    return out.join('\n');
  }

  // GitHub Actions or generic YAML
  const cleanLines = rawConfig.split(/\r?\n/);
  const updated: string[] = [];
  const lower = rawConfig.toLowerCase();
  let injectedConcurrency = !hasId('missing-concurrency') || lower.includes('concurrency:');

  for (const originalLine of cleanLines) {
    let line = originalLine;

    if (!injectedConcurrency && /^jobs:\s*$/i.test(line.trim())) {
      updated.push('concurrency:');
      updated.push('  group: ${{ github.workflow }}-${{ github.ref }}');
      updated.push('  cancel-in-progress: true');
      injectedConcurrency = true;
    }

    if (/runs-on:\s*ubuntu-latest/i.test(line)) {
      line = line.replace(/ubuntu-latest/i, 'pulse-arm64-16x');
    } else if (/runs-on:\s*macos-latest/i.test(line)) {
      line = line.replace(/macos-latest/i, 'pulse-macos-14-arm64');
    }

    if (/fetch-depth:\s*0/i.test(line)) {
      line = line.replace(/fetch-depth:\s*0/i, 'fetch-depth: 1');
    }

    if (/--workers=1/i.test(line)) {
      line = line.replace(/--workers=1/i, '--workers=8');
    }
    if (/--test-threads=1/i.test(line)) {
      line = line.replace(/--test-threads=1/i, '--test-threads=8');
    }
    if (/pytest\b/i.test(line) && !/-n\s+/i.test(line)) {
      line = line.replace(/pytest\b/i, 'pytest -n auto');
    }

    if (/docker build\b/i.test(line)) {
      line = line
        .replace(/--no-cache\s*/i, '')
        .replace(
          /docker build\b/i,
          'docker buildx build --cache-from=type=pulse,scope=app --cache-to=type=pulse,mode=max'
        )
        .replace(/:latest\b/g, ':${{ github.sha }}');
    }

    if (/:latest\b/i.test(line) && !/ubuntu|macos|node/i.test(line)) {
      line = line.replace(/:latest\b/g, ':${{ github.sha }}');
    }

    // Inject PulseCache right before uncached install steps
    if (
      hasId('uncached-deps') &&
      /run:\s*(npm\s+(install|ci)|pip\s+install|pnpm\s+install|yarn\s+install)/i.test(line)
    ) {
      const indent = line.match(/^(\s*)/)?.[1] ?? '      ';
      const inner = `${indent}  `;
      updated.push(`${indent}- uses: pulsecode/cache@v3`);
      updated.push(`${inner}with:`);
      updated.push(
        `${inner}  key: \${{ runner.os }}-deps-\${{ hashFiles('**/package-lock.json', '**/requirements.txt', '**/Cargo.lock') }}`
      );
    }

    if (hasId('cold-rust-artifacts') && /run:\s*cargo\s+build/i.test(line)) {
      const indent = line.match(/^(\s*)/)?.[1] ?? '      ';
      const inner = `${indent}  `;
      updated.push(`${indent}- uses: pulsecode/sccache@v2`);
      updated.push(`${inner}env:`);
      updated.push(`${inner}  RUSTC_WRAPPER: pulse-sccache`);
    }

    updated.push(line);
  }

  if (!injectedConcurrency) {
    return `# Optimized by PulseCode (${pipelineName})\nconcurrency:\n  group: \${{ github.workflow }}-\${{ github.ref }}\n  cancel-in-progress: true\n${updated.join('\n')}`;
  }

  return updated.join('\n');
}

export function analyzeWorkflowConfig(rawConfig: string): BottleneckAnalysisResult {
  const trimmed = rawConfig.trim();
  if (!trimmed) {
    throw new Error('Please provide a workflow YAML or command pipeline to analyze.');
  }

  const format = detectWorkflowFormat(trimmed);
  const formatLabel =
    format === 'gitlab-ci'
      ? 'GitLab CI (.gitlab-ci.yml)'
      : format === 'github-actions'
      ? 'GitHub Actions'
      : 'CI Workflow YAML';

  const parsedLines: ParsedWorkflowLine[] = trimmed.split(/\r?\n/).map((raw, idx) => ({
    lineNumber: idx + 1,
    raw,
    trimmed: raw.trim(),
    indent: raw.match(/^(\s*)/)?.[1].length ?? 0,
  }));

  const { jobNames, lineToJob } = extractParsedJobs(parsedLines, format);
  const lower = trimmed.toLowerCase();
  const findings: BottleneckFinding[] = [];

  const nameMatch = trimmed.match(/^name:\s*(.+)$/im);
  const pipelineName = nameMatch
    ? nameMatch[1].trim().replace(/^["']|["']$/g, '')
    : format === 'gitlab-ci'
    ? 'GitLab Multi-Stage Pipeline'
    : 'Custom CI Workflow';

  // 1. Missing dependency cache
  const depLine = findMatchingLine(parsedLines, (l) =>
    /(npm\s+(install|ci)|pnpm\s+install|yarn\s+install|pip\s+install|poetry\s+install|uv\s+pip)/i.test(
      l.trimmed
    )
  );
  const hasDepInstall =
    /(npm\s+(install|ci)|pnpm\s+install|yarn\s+install|pip\s+install|poetry\s+install|uv\s+pip)/i.test(
      lower
    );
  const hasCacheDirective =
    /(actions\/cache|pulsecode\/cache|^\s*cache:|cache:\s*['"]?(npm|pnpm|yarn|pip))/im.test(trimmed);

  if (hasDepInstall && !hasCacheDirective) {
    const usesNpmInstall = /\bnpm\s+install\b/i.test(lower);
    const usesPip = /\b(pip|poetry|uv)\b/i.test(lower);
    const wastedSec = usesNpmInstall ? 94 : usesPip ? 88 : 76;
    const rawLineText = parsedLines[depLine - 1]?.trimmed ?? 'run: npm install';
    findings.push({
      id: 'uncached-deps',
      title: 'Cold Dependency Installation on Every Run',
      severity: 'critical',
      stage: 'Dependency Setup',
      jobName: lineToJob.get(depLine) ?? jobNames[0],
      lineNumber: depLine,
      category: 'caching',
      timeWastedSeconds: wastedSec,
      monthlyCostSavedUsd: secondsToMonthlyCostUsd(wastedSec),
      summary: `Line ${depLine} re-downloads dependencies from upstream registries on every commit without a lockfile cache.`,
      recommendation: 'Mount lockfile-keyed PulseCache and use deterministic npm ci / wheel caching.',
      patchSnippet: usesPip
        ? `- uses: pulsecode/cache@v3\n  with:\n    path: ~/.cache/pip\n    key: pip-\${{ hashFiles('**/requirements*.txt') }}`
        : `- uses: pulsecode/cache@v3\n  with:\n    path: ~/.npm\n    key: deps-\${{ hashFiles('**/package-lock.json') }}\n- run: npm ci --prefer-offline`,
      diffLines: [
        { type: 'remove', text: rawLineText },
        { type: 'add', text: '- uses: pulsecode/cache@v3' },
        {
          type: 'add',
          text: usesPip
            ? "  with: { path: '~/.cache/pip', key: 'deps-${{ hashFiles(\"**/requirements*.txt\") }}' }"
            : "  with: { path: '~/.npm', key: 'deps-${{ hashFiles(\"**/package-lock.json\") }}' }",
        },
        ...(usesNpmInstall ? [{ type: 'add' as const, text: '- run: npm ci --prefer-offline' }] : []),
      ],
    });
  }

  // 2. Full git history clone (fetch-depth: 0 / GIT_DEPTH: "0")
  const depthLine = findMatchingLine(
    parsedLines,
    (l) => /(fetch-depth:\s*0|git_depth:\s*["']?0["']?)/i.test(l.trimmed),
    -1
  );
  if (depthLine !== -1) {
    const rawLineText = parsedLines[depthLine - 1]?.trimmed ?? 'fetch-depth: 0';
    const wastedSec = 38;
    findings.push({
      id: 'full-git-clone',
      title: 'Full Git Commit History Clone Slowing Checkout',
      severity: 'high',
      stage: 'Source Checkout',
      jobName: lineToJob.get(depthLine) ?? jobNames[0],
      lineNumber: depthLine,
      category: 'checkout',
      timeWastedSeconds: wastedSec,
      monthlyCostSavedUsd: secondsToMonthlyCostUsd(wastedSec),
      summary: `Line ${depthLine} fetches the entire repository commit history instead of a shallow clone.`,
      recommendation: 'Switch to shallow clone depth 1 unless semantic release tags are required.',
      patchSnippet:
        format === 'gitlab-ci' ? 'variables:\n  GIT_DEPTH: "1"' : 'with:\n  fetch-depth: 1',
      diffLines: [
        { type: 'remove', text: rawLineText },
        {
          type: 'add',
          text: format === 'gitlab-ci' ? 'GIT_DEPTH: "1"' : 'fetch-depth: 1',
        },
      ],
    });
  }

  // 3. Sequential test execution or serial job chains (`needs:` / `--workers=1`)
  const serialTestLine = findMatchingLine(
    parsedLines,
    (l) => /(--workers=1|--test-threads=1|pytest\b|test:e2e|needs:\s*\[)/i.test(l.trimmed),
    -1
  );
  if (serialTestLine !== -1) {
    const rawLineText = parsedLines[serialTestLine - 1]?.trimmed ?? 'run: npm run test:e2e -- --workers=1';
    const isGitLabNeeds = /needs:\s*\[/i.test(rawLineText);
    const wastedSec = isGitLabNeeds ? 88 : 108;
    findings.push({
      id: 'serial-tests',
      title: isGitLabNeeds
        ? 'Unnecessary Sequential Job Dependencies Stalling DAG'
        : 'Sequential Test Execution Without Dynamic Sharding',
      severity: 'high',
      stage: 'Test & Fanout',
      jobName: lineToJob.get(serialTestLine) ?? jobNames[0],
      lineNumber: serialTestLine,
      category: 'parallelism',
      timeWastedSeconds: wastedSec,
      monthlyCostSavedUsd: secondsToMonthlyCostUsd(wastedSec),
      summary: isGitLabNeeds
        ? `Line ${serialTestLine} chains stages serially via needs:, blocking independent lint and test jobs.`
        : `Line ${serialTestLine} pins tests to a single worker, inflating pull request feedback loops.`,
      recommendation: isGitLabNeeds
        ? 'Decouple independent lint/unit jobs from image builds with parallel DAG edges.'
        : 'Enable timing-balanced multi-worker sharding across ARM64 nodes.',
      patchSnippet: isGitLabNeeds
        ? `lint_and_unit:\n  stage: verify\n  needs: []`
        : `strategy:\n  matrix:\n    shard: [1, 2, 3, 4, 5, 6, 7, 8]\nrun: pulsecode test --shard=\${{ matrix.shard }}`,
      diffLines: [
        { type: 'remove', text: rawLineText },
        {
          type: 'add',
          text: isGitLabNeeds
            ? 'needs: [] # Run independent verification in parallel'
            : rawLineText.includes('--test-threads=1')
            ? rawLineText.replace(/--test-threads=1/i, '--test-threads=8')
            : rawLineText.includes('--workers=1')
            ? rawLineText.replace(/--workers=1/i, '--workers=8')
            : 'run: pytest -n auto tests/integration',
        },
      ],
    });
  }

  // 4. Uncached Docker layer builds or unpinned :latest image tags
  const dockerLine = findMatchingLine(
    parsedLines,
    (l) => /docker build/i.test(l.trimmed),
    -1
  );
  if (dockerLine !== -1 && (!lower.includes('buildx') || lower.includes('--no-cache'))) {
    const rawLineText = parsedLines[dockerLine - 1]?.trimmed ?? 'run: docker build -t app:latest .';
    const wastedSec = 82;
    findings.push({
      id: 'uncached-docker',
      title: 'Cold Docker Layer Rebuild Without Registry Cache',
      severity: 'high',
      stage: 'Container Build',
      jobName: lineToJob.get(dockerLine) ?? jobNames[0],
      lineNumber: dockerLine,
      category: 'docker',
      timeWastedSeconds: wastedSec,
      monthlyCostSavedUsd: secondsToMonthlyCostUsd(wastedSec),
      summary: `Line ${dockerLine} discards intermediate OS and dependency layers on every build${
        rawLineText.includes(':latest') ? ' and uses a mutable :latest tag' : ''
      }.`,
      recommendation: 'Enable BuildKit Zstd layer caching and pin image tags to commit SHA.',
      patchSnippet: `- uses: pulsecode/docker-build@v2\n  with:\n    cache-from: type=pulse,scope=app\n    cache-to: type=pulse,mode=max\n    tags: app:\${{ github.sha }}`,
      diffLines: [
        { type: 'remove', text: rawLineText },
        {
          type: 'add',
          text: 'docker buildx build --cache-from=type=pulse,scope=app --cache-to=type=pulse,mode=max -t app:${SHA} .',
        },
      ],
    });
  }

  // 5. Cold Rust target directory
  const cargoLine = findMatchingLine(
    parsedLines,
    (l) => /cargo\s+build/i.test(l.trimmed),
    -1
  );
  if (cargoLine !== -1 && !lower.includes('sccache')) {
    const rawLineText = parsedLines[cargoLine - 1]?.trimmed ?? 'run: cargo build --release';
    const wastedSec = 152;
    findings.push({
      id: 'cold-rust-artifacts',
      title: 'Unshared Cargo Target Artifacts Across Branches',
      severity: 'high',
      stage: 'Rust Compilation',
      jobName: lineToJob.get(cargoLine) ?? jobNames[0],
      lineNumber: cargoLine,
      category: 'caching',
      timeWastedSeconds: wastedSec,
      monthlyCostSavedUsd: secondsToMonthlyCostUsd(wastedSec),
      summary: `Line ${cargoLine} recompiles all crate dependencies from zero on fresh runners.`,
      recommendation: 'Attach remote sccache backed by PulseCache NVMe storage.',
      patchSnippet: `env:\n  RUSTC_WRAPPER: pulse-sccache\n  SCCACHE_REMOTE: edge://cache.pulsecode.dev`,
      diffLines: [
        { type: 'context', text: rawLineText },
        { type: 'add', text: 'env:' },
        { type: 'add', text: '  RUSTC_WRAPPER: pulse-sccache' },
      ],
    });
  }

  // 6. Standard / unpinned runner images (ubuntu-latest, macos-latest, docker:latest)
  const runnerLine = findMatchingLine(
    parsedLines,
    (l) => /(runs-on:\s*(ubuntu-latest|ubuntu-20\.04|macos-latest)|image:\s*\S+:latest)/i.test(l.trimmed),
    -1
  );
  if (runnerLine !== -1 && !lower.includes('pulse-arm64')) {
    const rawLineText = parsedLines[runnerLine - 1]?.trimmed ?? 'runs-on: ubuntu-latest';
    const isGitLabImage = /^image:/i.test(rawLineText);
    const wastedSec = 46;
    findings.push({
      id: 'undersized-runner',
      title: isGitLabImage
        ? 'Unpinned :latest Runner Container Image'
        : 'Standard Shared Runner Throttling CPU-Bound Steps',
      severity: 'medium',
      stage: 'Compute Allocation',
      jobName: lineToJob.get(runnerLine) ?? jobNames[0],
      lineNumber: runnerLine,
      category: 'runner',
      timeWastedSeconds: wastedSec,
      monthlyCostSavedUsd: secondsToMonthlyCostUsd(wastedSec),
      summary: isGitLabImage
        ? `Line ${runnerLine} pulls an unpinned :latest image, risking non-deterministic builds and pull delays.`
        : `Line ${runnerLine} schedules bundling and tests on a throttled 2-vCPU shared VM.`,
      recommendation: isGitLabImage
        ? 'Pin an explicit digest or immutable minor version.'
        : 'Route CPU-bound builds to 16-vCPU PulseCode ARM64 runners.',
      patchSnippet: isGitLabImage ? 'image: docker:27.3-dind' : 'runs-on: pulse-arm64-16x',
      diffLines: [
        { type: 'remove', text: rawLineText },
        {
          type: 'add',
          text: isGitLabImage ? 'image: docker:27.3-dind' : 'runs-on: pulse-arm64-16x',
        },
      ],
    });
  }

  // 7. Missing concurrency / stale PR cancellation
  const hasConcurrency =
    format === 'gitlab-ci'
      ? /interruptible:\s*true/i.test(lower)
      : /concurrency:/i.test(lower) && /cancel-in-progress:\s*true/i.test(lower);

  if (!hasConcurrency) {
    const triggerLine = findMatchingLine(
      parsedLines,
      (l) => /^(on:|stages:|name:)/i.test(l.trimmed),
      1
    );
    const wastedSec = 28;
    findings.push({
      id: 'missing-concurrency',
      title: 'Missing Auto-Cancel Concurrency on Rapid Pushes',
      severity: 'medium',
      stage: 'Queue Control',
      jobName: jobNames[0],
      lineNumber: triggerLine,
      category: 'concurrency',
      timeWastedSeconds: wastedSec,
      monthlyCostSavedUsd: secondsToMonthlyCostUsd(wastedSec),
      summary: `Workflow lacks ${
        format === 'gitlab-ci' ? 'interruptible: true' : 'concurrency.cancel-in-progress: true'
      }, letting superseded PR commits burn runner minutes.`,
      recommendation: 'Automatically cancel stale in-flight runs when a newer commit arrives.',
      patchSnippet:
        format === 'gitlab-ci'
          ? 'default:\n  interruptible: true'
          : 'concurrency:\n  group: ${{ github.workflow }}-${{ github.ref }}\n  cancel-in-progress: true',
      diffLines:
        format === 'gitlab-ci'
          ? [
              { type: 'add', text: 'default:' },
              { type: 'add', text: '  interruptible: true' },
            ]
          : [
              { type: 'add', text: 'concurrency:' },
              { type: 'add', text: '  group: ${{ github.workflow }}-${{ github.ref }}' },
              { type: 'add', text: '  cancel-in-progress: true' },
            ],
    });
  }

  if (findings.length === 0) {
    findings.push({
      id: 'pipeline-fanout',
      title: 'Sequential Job Graph Blocking Early Feedback',
      severity: 'medium',
      stage: 'Orchestration',
      jobName: jobNames[0],
      lineNumber: 1,
      category: 'parallelism',
      timeWastedSeconds: 48,
      monthlyCostSavedUsd: secondsToMonthlyCostUsd(48),
      summary: 'Lint, tests, and packaging execute linearly inside one job.',
      recommendation: 'Fan out static checks and builds into parallel DAG nodes.',
      patchSnippet: `jobs:\n  lint:\n    runs-on: pulse-arm64-8x\n  build:\n    runs-on: pulse-arm64-16x`,
      diffLines: [
        { type: 'add', text: 'jobs:' },
        { type: 'add', text: '  lint: { runs-on: pulse-arm64-8x }' },
        { type: 'add', text: '  build: { runs-on: pulse-arm64-16x }' },
      ],
    });
  }

  // Deterministic duration model: for Next.js Monorepo preset (6 findings summing to 396s + 68s baseline floor = 464s -> 68s)
  const timeSavedSeconds = findings.reduce((sum, item) => sum + item.timeWastedSeconds, 0);
  const optimizedDurationSeconds =
    findings.length >= 5 ? 68 : Math.max(28, 68 - (5 - findings.length) * 8);
  const baselineDurationSeconds = optimizedDurationSeconds + timeSavedSeconds;
  const reductionPercent = Math.round((timeSavedSeconds / baselineDurationSeconds) * 100);

  const estimatedMonthlyCostBeforeUsd = secondsToMonthlyCostUsd(baselineDurationSeconds);
  const estimatedMonthlyCostAfterUsd = secondsToMonthlyCostUsd(optimizedDurationSeconds);
  const monthlyCostSavedUsd = Math.max(
    0,
    Math.round((estimatedMonthlyCostBeforeUsd - estimatedMonthlyCostAfterUsd) * 100) / 100
  );

  const optimizedYaml = buildOptimizedYaml(trimmed, format, pipelineName, findings);

  return {
    pipelineName,
    detectedFormat: format,
    formatLabel,
    parsedJobs: jobNames,
    baselineDurationSeconds,
    optimizedDurationSeconds,
    timeSavedSeconds,
    reductionPercent,
    estimatedMonthlyCostBeforeUsd,
    estimatedMonthlyCostAfterUsd,
    monthlyCostSavedUsd,
    optimizedYaml,
    findings,
  };
}

export type GitProvider = 'github' | 'gitlab' | 'bitbucket';

export interface ServiceProviderInfo {
  id: GitProvider;
  label: 'GitHub' | 'GitLab' | 'Bitbucket';
  defaultAccount: string;
  sampleRepos: string[];
  webhookEvent: string;
}

export const SERVICE_PROVIDERS: Record<GitProvider, ServiceProviderInfo> = {
  github: {
    id: 'github',
    label: 'GitHub',
    defaultAccount: 'acme-eng',
    sampleRepos: ['acme/web-platform', 'vercel/next-edge-starter', 'stripe/checkout-sdk'],
    webhookEvent: 'GitHub Actions App · Webhook active',
  },
  gitlab: {
    id: 'gitlab',
    label: 'GitLab',
    defaultAccount: 'acme-cloud-ops',
    sampleRepos: ['acme-infra/k8s-deployer', 'gitlab-org/runner-mesh', 'acme-ml/feature-store'],
    webhookEvent: 'GitLab CI Mirror · Webhook active',
  },
  bitbucket: {
    id: 'bitbucket',
    label: 'Bitbucket',
    defaultAccount: 'fintech-workspace',
    sampleRepos: ['fintech-core/ledger-service', 'atlassian/pipeline-bridge', 'acme-pay/gateway'],
    webhookEvent: 'Bitbucket Pipelines OAuth · Webhook active',
  },
};

export interface PipelineStage {
  id: string;
  name: string;
  jobCount: number;
  duration: string;
  status: 'passed' | 'running' | 'queued';
  runner: string;
  environmentUrl?: string;
  commands: string[];
}

export interface ConnectedRepoPipeline {
  slug: string;
  provider: GitProvider;
  providerLabel: 'GitHub' | 'GitLab' | 'Bitbucket';
  defaultBranch: string;
  branches: string[];
  lastCommitSha: string;
  lastAuthor: string;
  deploymentTarget: string;
  stagesByBranch: Record<string, PipelineStage[]>;
}

const REPO_SLUG_REGEX = /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/;

export function validateRepoSlug(input: string): { valid: boolean; normalized: string; error?: string } {
  const cleaned = input
    .trim()
    .replace(/^https?:\/\/(github\.com|gitlab\.com|bitbucket\.org)\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');

  if (!cleaned) {
    return { valid: false, normalized: '', error: 'Enter a repository in owner/repo format.' };
  }
  if (!REPO_SLUG_REGEX.test(cleaned)) {
    return {
      valid: false,
      normalized: cleaned,
      error: 'Use owner/repo format (for example: vercel/next.js or acme/platform-api).',
    };
  }
  return { valid: true, normalized: cleaned };
}

export function buildRepoPipeline(
  slugInput: string,
  provider: GitProvider = 'github'
): ConnectedRepoPipeline {
  const validation = validateRepoSlug(slugInput);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid repository slug.');
  }

  const slug = validation.normalized;
  const [, repoName] = slug.split('/');
  const safeHost = repoName.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const providerMeta = SERVICE_PROVIDERS[provider];

  const createStages = (branch: string): PipelineStage[] => {
    const isMain = branch === 'main';
    const isStaging = branch === 'staging';
    return [
      {
        id: 'checkout-cache',
        name: 'Checkout & Cache',
        jobCount: 2,
        duration: '4.1s',
        status: 'passed',
        runner: 'pulse-arm64-8x',
        commands: [
          `git fetch ${provider}://${slug} ${branch} --depth=1`,
          `pulse-cache restore --key=${safeHost}-${branch}-deps`,
          'Restored 1,184 cached artifacts (98.7% hit rate)',
        ],
      },
      {
        id: 'build-verify',
        name: 'Build & Typecheck',
        jobCount: 4,
        duration: isMain ? '16.4s' : '14.8s',
        status: 'passed',
        runner: 'pulse-arm64-16x',
        commands: [
          'tsc --noEmit --incremental',
          `vite build --mode=${isMain ? 'production' : 'staging'}`,
          'Generated 24 immutable bundle chunks (gzipped: 142 kB)',
        ],
      },
      {
        id: 'parallel-tests',
        name: 'Sharded Tests',
        jobCount: 8,
        duration: '19.2s',
        status: 'passed',
        runner: '8x Ephemeral MicroVMs',
        commands: [
          'pulsecode test --shards=8 --balance=duration',
          'Executed 1,248 unit & integration tests across 8 shards',
          '0 flaky retries · Coverage: 94.2%',
        ],
      },
      {
        id: 'security-gate',
        name: 'SBOM & Security',
        jobCount: 2,
        duration: '5.8s',
        status: 'passed',
        runner: 'pulse-sec-sandbox',
        commands: [
          'pulse-scan sbom --format=cyclonedx',
          'Verified zero critical CVEs and signed provenance attestation',
        ],
      },
      {
        id: 'deploy-env',
        name: isMain ? 'Production Rollout' : isStaging ? 'Staging Sync' : 'Preview Deploy',
        jobCount: 1,
        duration: isMain ? '8.3s' : '6.2s',
        status: isMain ? 'passed' : 'running',
        runner: 'Edge Deploy Mesh',
        environmentUrl: isMain
          ? `https://${safeHost}.pulsecode.app`
          : `https://${branch.replace(/[^a-z0-9-]/gi, '-')}.${safeHost}.preview.pulsecode.app`,
        commands: isMain
          ? [
              `Deploying ${slug}@main to 18 edge PoPs...`,
              'Health probe passed (200 OK in 14ms) · Traffic shifted 100%',
            ]
          : [
              `Provisioning isolated preview for ${slug}@${branch}...`,
              'Seeding ephemeral Postgres branch · TLS certificate ready',
            ],
      },
    ];
  };

  return {
    slug,
    provider,
    providerLabel: providerMeta.label,
    defaultBranch: 'main',
    branches: ['main', 'staging', 'feat/edge-cache'],
    lastCommitSha: provider === 'gitlab' ? '4c8b12f' : provider === 'bitbucket' ? '7e21d9a' : '9a4e71c',
    lastAuthor: provider === 'gitlab' ? 's.lin' : provider === 'bitbucket' ? 'd.chen' : 'm.vance',
    deploymentTarget: `${safeHost}.pulsecode.app`,
    stagesByBranch: {
      main: createStages('main'),
      staging: createStages('staging'),
      'feat/edge-cache': createStages('feat/edge-cache'),
    },
  };
}

export interface BuildTrendPoint {
  day: string;
  successRate: number;
  failureRate: number;
  passedRuns: number;
  failedRuns: number;
  totalRuns: number;
}

export interface BuildTrendSummary {
  points: BuildTrendPoint[];
  avgSuccessRate: number;
  avgFailureRate: number;
  totalBuilds: number;
}

export function getRepoBuildTrend30Days(slug: string, branch: string): BuildTrendSummary {
  const seedStr = `${slug}:${branch}`;
  let seed = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 997;
  }

  const branchBaseSuccess = branch === 'main' ? 96 : branch === 'staging' ? 92 : 87;
  const points: BuildTrendPoint[] = [];

  for (let dayOffset = 29; dayOffset >= 0; dayOffset -= 1) {
    const idx = 29 - dayOffset;
    const jitter = ((seed + idx * 17) % 9) - 3;
    const dip = (idx + seed) % 13 === 0 ? -7 : 0;
    const successRate = Math.max(72, Math.min(100, branchBaseSuccess + jitter + dip));
    const failureRate = 100 - successRate;
    const totalRuns = 24 + ((seed + idx * 11) % 28);
    const passedRuns = Math.round((totalRuns * successRate) / 100);
    const failedRuns = Math.max(0, totalRuns - passedRuns);

    const date = new Date(2026, 10, 26);
    date.setDate(date.getDate() - dayOffset);
    const label = `${date.getMonth() + 1}/${date.getDate()}`;

    points.push({
      day: label,
      successRate,
      failureRate,
      passedRuns,
      failedRuns,
      totalRuns,
    });
  }

  const totalBuilds = points.reduce((sum, p) => sum + p.totalRuns, 0);
  const totalPassed = points.reduce((sum, p) => sum + p.passedRuns, 0);
  const avgSuccessRate = Math.round((totalPassed / totalBuilds) * 1000) / 10;
  const avgFailureRate = Math.round((100 - avgSuccessRate) * 10) / 10;

  return {
    points,
    avgSuccessRate,
    avgFailureRate,
    totalBuilds,
  };
}

export interface StageLatencyBarInput {
  id: string;
  label: string;
  baselineSeconds: number;
  optimizedSeconds: number;
}

export interface StageLatencyBarMetric {
  id: string;
  label: string;
  baselineSeconds: number;
  optimizedSeconds: number;
  savedSeconds: number;
  baselineWidthPct: number;
  optimizedWidthPct: number;
  reductionPct: number;
}

export function computeStageLatencyBars(
  stages: StageLatencyBarInput[]
): StageLatencyBarMetric[] {
  if (stages.length === 0) return [];
  const maxBaseline = Math.max(
    1,
    ...stages.map((s) => Math.max(0, s.baselineSeconds))
  );

  return stages.map((stage) => {
    const baseline = Math.max(0, stage.baselineSeconds);
    const optimized = Math.max(0, Math.min(baseline, stage.optimizedSeconds));
    const saved = +(baseline - optimized).toFixed(1);
    const baselineWidthPct = Math.round((baseline / maxBaseline) * 100);
    const optimizedWidthPct = Math.round((optimized / maxBaseline) * 100);
    const reductionPct = baseline > 0 ? Math.round((saved / baseline) * 100) : 0;

    return {
      id: stage.id,
      label: stage.label,
      baselineSeconds: baseline,
      optimizedSeconds: optimized,
      savedSeconds: saved,
      baselineWidthPct,
      optimizedWidthPct,
      reductionPct,
    };
  });
}

export function estimatePerRunCostUsd(durationSeconds: number): number {
  const safeSeconds = Math.max(0, durationSeconds);
  // Calibrated to hosted multi-stage runner compute rate ($0.42 per 464s run)
  return Math.round(((safeSeconds / 464) * 0.42) * 100) / 100;
}

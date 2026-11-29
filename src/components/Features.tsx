import React from 'react';

const PRIMARY_CAPABILITIES = [
  {
    number: '01',
    title: 'Semantic Security & Code Review',
    description:
      'Analyze full dependency graphs on every pull request to isolate SQL injection paths, permission drift, and breaking API contracts before staging.',
    outcome: '3.2s median scan · 99.1% signal',
    traceLines: [
      { status: 'PASS', text: 'auth/session.ts — HMAC timing-safe comparison verified' },
      { status: 'WARN', text: 'api/orders.ts:44 — parameterized query enforced (+0ms)' },
    ],
  },
  {
    number: '02',
    title: 'YAML Bottleneck Analyzer',
    description:
      'Parse GitHub Actions and PulseCode workflows to detect uncached toolchains, serial matrix steps, and under-sharded Playwright suites with one-click patches.',
    outcome: '64% median pipeline speedup',
    traceLines: [
      { status: 'FIX', text: 'Install deps: 18.4s -> 3.2s via content-addressed cache' },
      { status: 'FIX', text: 'E2E tests: 52.0s -> 18.6s across 8 parallel shards' },
    ],
  },
];

const SECONDARY_CAPABILITIES = [
  {
    number: '03',
    title: 'Instant PR Previews',
    description:
      'Provision isolated HTTPS preview URLs and seeded ephemeral databases automatically on pull request open.',
    metric: 'Zero config · Automatic TLS',
  },
  {
    number: '04',
    title: 'Distributed Edge Cache',
    description:
      'Content-addressed AST, Cargo, and Docker layer caching replicated across 18 edge storage regions.',
    metric: '98.4% median cache hit rate',
  },
  {
    number: '05',
    title: 'Elastic ARM64 Runners',
    description:
      'Dedicated 32-vCPU bare-metal workers scale inside 3 seconds with zero noisy-neighbor CPU throttling.',
    metric: '1,420 warm pool nodes',
  },
  {
    number: '06',
    title: 'Secret Vault & Ephemeral IAM',
    description:
      'Inject AES-256 encrypted environment secrets at step runtime and scrub microVM memory on termination.',
    metric: 'SOC2 Type II · ISO 27001',
  },
];

export const Features: React.FC = () => {
  return (
    <section id="features" className="py-16 lg:py-24 bg-slate-50/70 dark:bg-[#0B0F14] border-b border-slate-200 dark:border-zinc-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400 mb-2.5">
              Core Platform Architecture
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white text-balance">
              Engineered for predictable CI velocity
            </h2>
          </div>
          <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-300 max-w-md leading-relaxed">
            Built around deterministic caching, bare-metal runner isolation, and verifiable deployment stages rather than brittle YAML workarounds.
          </p>
        </div>

        {/* Row 1: Asymmetric Featured Architecture Cards (7 cols + 5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
          {PRIMARY_CAPABILITIES.map((item, idx) => (
            <div
              key={item.number}
              className={`${
                idx === 0 ? 'lg:col-span-7' : 'lg:col-span-5'
              } rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors duration-150 hover:border-slate-400 dark:hover:border-zinc-600`}
            >
              <div>
                <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-200 dark:border-zinc-800">
                  <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                    {item.number}.
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-zinc-400">
                    {item.outcome}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-950 dark:text-white mb-2.5">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-950 p-3.5 font-mono text-xs space-y-1.5 overflow-x-auto">
                {item.traceLines.map((line, lIdx) => (
                  <div key={lIdx} className="flex items-start gap-2.5">
                    <span
                      className={`font-bold shrink-0 ${
                        line.status === 'PASS'
                          ? 'text-emerald-400'
                          : line.status === 'FIX'
                          ? 'text-blue-400'
                          : 'text-amber-400'
                      }`}
                    >
                      [{line.status}]
                    </span>
                    <span className="text-zinc-300">{line.text}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Row 2: Hairline-Ruled 4-Cell Technical Specification Ledger */}
        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-zinc-800 overflow-hidden">
          {SECONDARY_CAPABILITIES.map((cap, idx) => (
            <div
              key={cap.number}
              className={`p-6 flex flex-col justify-between gap-6 transition-colors duration-150 hover:bg-slate-50/70 dark:hover:bg-zinc-900/50 ${
                idx >= 2 ? 'sm:border-t lg:border-t-0 border-slate-200 dark:border-zinc-800' : ''
              }`}
            >
              <div>
                <div className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums mb-3">
                  {cap.number}.
                </div>
                <h3 className="text-base font-bold text-slate-950 dark:text-white mb-2">
                  {cap.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                  {cap.description}
                </p>
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 text-xs font-mono tabular-nums text-slate-600 dark:text-zinc-400">
                {cap.metric}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

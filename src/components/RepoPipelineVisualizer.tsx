import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  GitBranch,
  Github,
  Layers,
  Link2,
  RefreshCw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  getRepoBuildTrend30Days,
  SERVICE_PROVIDERS,
  validateRepoSlug,
  type ConnectedRepoPipeline,
  type GitProvider,
} from '../utils/workflowAnalyzer';

interface RepoPipelineVisualizerProps {
  embedded?: boolean;
  connectedRepo: ConnectedRepoPipeline;
  connectedAccountsCount: number;
  onSyncRepository: (provider: GitProvider, slug: string) => void;
  onOpenProviderModal: () => void;
}

export const RepoPipelineVisualizer: React.FC<RepoPipelineVisualizerProps> = ({
  embedded = false,
  connectedRepo,
  connectedAccountsCount,
  onSyncRepository,
  onOpenProviderModal,
}) => {
  const [repoInput, setRepoInput] = useState(connectedRepo.slug);
  const [selectedBranch, setSelectedBranch] = useState<string>('main');
  const [selectedStageId, setSelectedStageId] = useState<string>('build-verify');
  const [connecting, setConnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  useEffect(() => {
    setRepoInput(connectedRepo.slug);
    setSelectedBranch('main');
    setSelectedStageId(connectedRepo.stagesByBranch.main[1].id);
  }, [connectedRepo]);

  const stages = connectedRepo.stagesByBranch[selectedBranch] || connectedRepo.stagesByBranch.main;
  const activeStage = stages.find((s) => s.id === selectedStageId) || stages[0];
  const sampleRepos = SERVICE_PROVIDERS[connectedRepo.provider].sampleRepos;
  const buildTrend = useMemo(
    () => getRepoBuildTrend30Days(connectedRepo.slug, selectedBranch),
    [connectedRepo.slug, selectedBranch]
  );

  const handleConnect = (targetSlug: string) => {
    setErrorMsg(null);
    const check = validateRepoSlug(targetSlug);
    if (!check.valid) {
      setErrorMsg(check.error || 'Enter a valid repository in owner/repo format.');
      return;
    }

    setConnecting(true);
    setTimeout(() => {
      try {
        onSyncRepository(connectedRepo.provider, check.normalized);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Connection failed.');
      } finally {
        setConnecting(false);
      }
    }, 300);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleConnect(repoInput);
  };

  const handleCopyStageCommands = () => {
    navigator.clipboard?.writeText(activeStage.commands.join('\n'));
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  };

  const pipelineCard = (
    <div
      id={embedded ? 'pipelines' : undefined}
      className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-[#11161D] overflow-hidden transition-colors"
    >
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D]">
        <form
          onSubmit={handleFormSubmit}
          className="flex flex-col md:flex-row items-stretch md:items-center gap-3"
        >
          <div className="relative flex-1">
            <label htmlFor="github-repo-input" className="sr-only">
              Repository slug (owner/repo)
            </label>
            <Github className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="github-repo-input"
              type="text"
              value={repoInput}
              onChange={(e) => {
                setRepoInput(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="owner/repository (e.g. vercel/next.js)"
              className="w-full min-h-[44px] sm:min-h-[40px] pl-10 pr-4 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] text-slate-900 dark:text-zinc-100 font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={connecting}
            className="min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {connecting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <GitBranch className="w-4 h-4" />
            )}
            <span>{connecting ? 'Syncing Repo...' : 'Sync Repository'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenProviderModal}
            className="min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-900 dark:text-zinc-100 text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Link2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Service Providers ({connectedAccountsCount})</span>
          </button>
        </form>

        {errorMsg && (
          <div
            role="alert"
            className="mt-3 px-3.5 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Quick-connect sample repos & Branch switcher */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-zinc-800/80">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-zinc-400">
              {connectedRepo.providerLabel} repositories:
            </span>
            {sampleRepos.map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() => handleConnect(slug)}
                className={`min-h-[36px] sm:min-h-0 px-2.5 py-1 rounded-md font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                  connectedRepo.slug === slug
                    ? 'bg-blue-700 dark:bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-[#090C10] border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-900'
                }`}
              >
                {slug}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-zinc-400 flex items-center gap-1">
              <GitBranch className="w-3.5 h-3.5" />
              <span>Branch:</span>
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#090C10] border border-slate-200 dark:border-zinc-800">
              {connectedRepo.branches.map((branch) => (
                <button
                  key={branch}
                  type="button"
                  onClick={() => setSelectedBranch(branch)}
                  className={`min-h-[36px] sm:min-h-0 px-2.5 py-1 rounded-md text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                    selectedBranch === branch
                      ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-sm font-semibold'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {branch}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Connected Workspace Metadata Strip */}
      <div className="px-5 sm:px-6 py-3 bg-slate-100/80 dark:bg-[#090C10] border-b border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-zinc-400">
        <div className="flex flex-wrap items-center gap-3 font-mono">
          <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-400 font-semibold">
            {connectedRepo.providerLabel}
          </span>
          <span className="font-semibold text-slate-900 dark:text-zinc-100">
            {connectedRepo.slug}
          </span>
          <span aria-hidden="true">·</span>
          <span>commit {connectedRepo.lastCommitSha}</span>
          <span aria-hidden="true">·</span>
          <span>author @{connectedRepo.lastAuthor}</span>
        </div>
        <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-mono font-medium">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Webhook synced</span>
        </div>
      </div>

      {/* Visual Deployment Pipeline DAG */}
      <div className="p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {stages.map((stage, index) => {
            const isSelected = activeStage.id === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedStageId(stage.id)}
                className={`text-left p-4 rounded-lg border transition-colors ${
                  isSelected
                    ? 'border-blue-700 dark:border-blue-500 bg-white dark:bg-[#0D1117] ring-1 ring-blue-600/30'
                    : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#090C10] hover:border-slate-300 dark:hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
                    0{index + 1} · {stage.jobCount} {stage.jobCount === 1 ? 'job' : 'jobs'}
                  </span>
                  <span className="text-[11px] font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                    {stage.duration}
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-zinc-50 mb-1 truncate">
                  {stage.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-zinc-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <span>{stage.status === 'passed' ? 'Passed' : 'Deploying'}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Stage Telemetry & Commands */}
        <div className="rounded-lg border border-zinc-800 bg-[#0D1117] p-5 text-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-zinc-800">
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-2">
                  <span>{activeStage.name}</span>
                  <span className="text-xs font-mono font-normal text-zinc-400">
                    ({activeStage.runner})
                  </span>
                </div>
                {activeStage.environmentUrl && (
                  <div className="text-xs font-mono text-blue-400 flex items-center gap-1 mt-0.5">
                    <ExternalLink className="w-3 h-3" />
                    <span>{activeStage.environmentUrl}</span>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyStageCommands}
              className="px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedCmd ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Stage Output</span>
                </>
              )}
            </button>
          </div>

          <div className="font-mono text-xs space-y-2 text-zinc-300">
            {activeStage.commands.map((cmd, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <span className="text-blue-400 select-none">$</span>
                <span className="leading-relaxed">{cmd}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 30-Day Historical Build Trend Bar Chart */}
        <div
          id="build-trend-chart"
          className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#090C10] p-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-1">
                <BarChart3 className="w-4 h-4" />
                <span>30-Day Historical Build Trend</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50">
                Pipeline success vs. failure rates for{' '}
                <span className="font-mono text-blue-700 dark:text-blue-400">
                  {connectedRepo.slug}@{selectedBranch}
                </span>
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-700 dark:bg-blue-600 inline-block" />
                <span>Success ({buildTrend.avgSuccessRate}%)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-600 inline-block" />
                <span>Failure ({buildTrend.avgFailureRate}%)</span>
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 font-mono font-semibold text-slate-700 dark:text-zinc-200 tabular-nums">
                {buildTrend.totalBuilds.toLocaleString()} runs / 30d
              </span>
            </div>
          </div>

          <div className="min-w-0 h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={buildTrend.points}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                barCategoryGap={3}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} vertical={false} />
                <XAxis
                  dataKey="day"
                  interval={4}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  unit="%"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1117',
                    borderColor: '#27272a',
                    borderRadius: '0.5rem',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) => [
                    `${value ?? 0}%`,
                    name === 'successRate' ? 'Success Rate' : 'Failure Rate',
                  ]}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Bar
                  dataKey="successRate"
                  stackId="rate"
                  fill="#1d4ed8"
                  radius={[0, 0, 2, 2]}
                />
                <Bar
                  dataKey="failureRate"
                  stackId="rate"
                  fill="#e11d48"
                  radius={[2, 2, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return pipelineCard;
  }

  return (
    <section id="pipelines" className="py-16 lg:py-20 bg-white dark:bg-[#090C10] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center mb-12">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-400 mb-2">
            Multi-Provider Pipeline Integration
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 mb-4 text-balance">
            Inspect live branch pipelines across Git providers
          </h2>
          <p className="text-base text-slate-600 dark:text-zinc-400">
            Sync a repository to view sharded stages, preview URLs, and 30-day pass rates.
          </p>
        </div>
        {pipelineCard}
      </div>
    </section>
  );
};

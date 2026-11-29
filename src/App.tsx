import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Activity,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Link2,
  Radar,
  RotateCcw,
  SlidersHorizontal,
  Terminal,
  Zap,
} from 'lucide-react';
import {
  Navbar,
  type PrimaryNavTab,
  type WorkspaceView,
} from './components/Navbar';
import { Hero } from './components/Hero';
import { Features } from './components/Features';
import { CostAnalyticsPanel } from './components/CostAnalyticsPanel';
import { RepoPipelineVisualizer } from './components/RepoPipelineVisualizer';
import {
  BottleneckAnalyzer,
  type AnalyzerOptimizationState,
} from './components/BottleneckAnalyzer';
import { PipelineBenchmarkRadar } from './components/PipelineBenchmarkRadar';
import { LiveLogStream } from './components/LiveLogStream';
import { TeamCollaboration } from './components/TeamCollaboration';
import {
  AutoScalePolicyCard,
  ClusterTelemetryCard,
  useClusterTelemetryState,
} from './components/SystemStatus';
import { InlineStatusAlert } from './components/InlineStatusAlert';
import { Pricing } from './components/Pricing';
import { Testimonials } from './components/Testimonials';
import { FAQ } from './components/FAQ';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { CommandPalette } from './components/CommandPalette';
import { ShortcutsModal } from './components/ShortcutsModal';
import {
  ServiceProviderModal,
  type ProviderAccountState,
} from './components/ServiceProviderModal';
import {
  buildRepoPipeline,
  type ConnectedRepoPipeline,
  type GitProvider,
} from './utils/workflowAnalyzer';
import {
  createCacheHitLogEntry,
  INITIAL_LOG_STREAM,
  type LogStreamEntry,
} from './utils/telemetry';
import {
  getStoredThemePreference,
  persistThemePreference,
  resolveTheme,
  type ThemePreference,
} from './utils/theme';
import {
  isEditableEventTarget,
  type ShortcutContextId,
  type ShortcutEntry,
} from './utils/shortcutsRegistry';
import {
  createCompletedStatusAlert,
  createRunningStatusAlert,
  createSyncStatusAlert,
  dismissStatusAlert,
  type InlineStatusAlertState,
} from './utils/statusAlert';

export type SandboxModuleId = 'pipeline' | 'logs' | 'runners' | 'benchmarks';
export type TourStepId = 'inspect-slow' | 'apply-cache' | 'traffic-spike';

const INITIAL_PROVIDER_ACCOUNTS: Record<GitProvider, ProviderAccountState> = {
  github: {
    connected: true,
    accountHandle: 'acme-eng',
    webhookSynced: true,
    readPipelines: true,
    syncPullRequests: true,
  },
  gitlab: {
    connected: false,
    accountHandle: 'acme-cloud-ops',
    webhookSynced: false,
    readPipelines: true,
    syncPullRequests: true,
  },
  bitbucket: {
    connected: false,
    accountHandle: 'fintech-workspace',
    webhookSynced: false,
    readPipelines: true,
    syncPullRequests: false,
  },
};

const SECTION_SHORTCUT_TARGETS: Record<string, string> = {
  '1': 'features',
  '2': 'analyzer',
  '3': 'pipelines',
  '4': 'benchmarking',
  '5': 'status',
};

const SANDBOX_SECTION_TO_MODULE: Record<string, SandboxModuleId> = {
  'workspace-preview': 'pipeline',
  pipelines: 'pipeline',
  analyzer: 'pipeline',
  'live-logs': 'logs',
  status: 'runners',
  'autoscale-policy': 'runners',
  benchmarking: 'benchmarks',
  collaboration: 'benchmarks',
};

const SANDBOX_MODULES: Array<{
  id: SandboxModuleId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'pipeline',
    label: '1. Pipeline & YAML',
    shortLabel: '1. Pipeline & YAML',
    icon: SlidersHorizontal,
  },
  {
    id: 'logs',
    label: '2. Live Logs & Failures',
    shortLabel: '2. Live Logs',
    icon: Terminal,
  },
  {
    id: 'runners',
    label: '3. Runners & Latency',
    shortLabel: '3. Runners & Latency',
    icon: Activity,
  },
  {
    id: 'benchmarks',
    label: '4. Benchmarks',
    shortLabel: '4. Benchmarks',
    icon: Radar,
  },
];

interface InteractiveSandboxViewProps {
  activeModule: SandboxModuleId;
  onSelectModule: (mod: SandboxModuleId) => void;
  connectedRepo: ConnectedRepoPipeline;
  connectedAccountsCount: number;
  onSyncRepository: (provider: GitProvider, slug: string) => void;
  onOpenProviderModal: () => void;
  statusAlert: InlineStatusAlertState | null;
  onDismissAlert: () => void;
  onBuildStart: (branch: string) => void;
  onBuildComplete: (outcome: 'success' | 'failure', branch: string, duration: string) => void;
  onBackToOverview: () => void;
  initialTourStepSignal?: { step: TourStepId; nonce: number } | null;
}

const InteractiveSandboxView: React.FC<InteractiveSandboxViewProps> = ({
  activeModule,
  onSelectModule,
  connectedRepo,
  connectedAccountsCount,
  onSyncRepository,
  onOpenProviderModal,
  statusAlert,
  onDismissAlert,
  onBuildStart,
  onBuildComplete,
  onBackToOverview,
  initialTourStepSignal = null,
}) => {
  const telemetry = useClusterTelemetryState();
  const [activeTourStep, setActiveTourStep] = useState<TourStepId | null>(null);
  const [sandboxLogs, setSandboxLogs] = useState<LogStreamEntry[]>(INITIAL_LOG_STREAM);
  const [mobileRepoExpanded, setMobileRepoExpanded] = useState(false);
  const [mobileSquadExpanded, setMobileSquadExpanded] = useState(false);
  const [presetSignal, setPresetSignal] = useState<{
    presetId: string;
    nonce: number;
    highlightCache?: boolean;
    action?: 'inspect' | 'apply-fix' | 'reset';
  } | null>(null);
  const [analyzerOptState, setAnalyzerOptState] = useState<AnalyzerOptimizationState>({
    appliedCount: 0,
    totalFindings: 6,
    cacheFixApplied: false,
    currentDurationSeconds: 464,
    baselineDurationSeconds: 464,
    monthlySavedUsd: 0,
  });

  const applyCacheFixSideEffects = useCallback(() => {
    setSandboxLogs((prev) => [...prev.slice(-39), createCacheHitLogEntry(Date.now())]);
    onBuildComplete('success', 'main', '68s');
  }, [onBuildComplete]);

  const handleRunTourStep = useCallback(
    (step: TourStepId) => {
      setActiveTourStep(step);
      if (step === 'inspect-slow') {
        onSelectModule('pipeline');
        setPresetSignal({
          presetId: 'monorepo-next',
          nonce: Date.now(),
          highlightCache: true,
          action: 'inspect',
        });
      } else if (step === 'apply-cache') {
        onSelectModule('pipeline');
        setPresetSignal({
          presetId: 'monorepo-next',
          nonce: Date.now(),
          highlightCache: false,
          action: 'apply-fix',
        });
        applyCacheFixSideEffects();
      } else if (step === 'traffic-spike') {
        onSelectModule('runners');
        telemetry.triggerSurgeAndAutoScale();
      }
    },
    [applyCacheFixSideEffects, onSelectModule, telemetry]
  );

  const handleResetTour = useCallback(() => {
    setActiveTourStep(null);
    onSelectModule('pipeline');
    setPresetSignal({
      presetId: 'monorepo-next',
      nonce: Date.now(),
      highlightCache: false,
      action: 'reset',
    });
    setSandboxLogs(INITIAL_LOG_STREAM);
    telemetry.handleResetPolicy();
    onDismissAlert();
  }, [onDismissAlert, onSelectModule, telemetry]);

  useEffect(() => {
    if (!initialTourStepSignal) return;
    handleRunTourStep(initialTourStepSignal.step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTourStepSignal]);

  return (
    <main
      key="sandbox"
      data-testid="live-sandbox-view"
      className="bg-slate-50 dark:bg-[#090C10] transition-colors min-h-[75vh] pb-24 md:pb-10"
    >
      {/* Compact Sandbox Header + Guided 3-Step Interactive Tour Bar */}
      <section className="py-5 sm:py-6 lg:py-7 bg-white dark:bg-[#0B0F14] text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400 mb-1.5">
                <Terminal className="w-3.5 h-3.5" />
                <span>Interactive Engineering Sandbox</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                Focused CI diagnostics &amp; cluster control
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenProviderModal}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 hover:border-slate-400 dark:hover:border-zinc-500 text-slate-800 dark:text-zinc-100 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Link2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                <span>Providers ({connectedAccountsCount})</span>
              </button>

              <button
                type="button"
                onClick={onBackToOverview}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Overview</span>
              </button>
            </div>
          </div>

          {/* Interactive 3-Step Tour & Preset Bar */}
          <div
            data-testid="sandbox-tour-bar"
            className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/90 dark:bg-[#11161D] p-3.5 sm:p-4"
          >
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div className="flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-zinc-100">
                  <Compass className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                  <span>One-Click Guided Tour:</span>
                </div>
                <button
                  type="button"
                  data-testid="tour-reset-btn"
                  onClick={handleResetTour}
                  className="xl:hidden min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#090C10] text-xs font-semibold text-slate-700 dark:text-zinc-200 inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Tour</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 flex-1">
                <button
                  type="button"
                  data-testid="tour-step-1"
                  onClick={() => handleRunTourStep('inspect-slow')}
                  className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg border text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                    activeTourStep === 'inspect-slow'
                      ? 'border-amber-600 dark:border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100'
                      : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#090C10] text-slate-800 dark:text-zinc-200 hover:border-amber-400 dark:hover:border-amber-600'
                  }`}
                >
                  <span className="truncate">1. Inspect Slow 464s Build</span>
                  <span className="font-mono text-[11px] text-amber-700 dark:text-amber-400 shrink-0 tabular-nums">
                    $0.42/run
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="tour-step-2"
                  onClick={() => handleRunTourStep('apply-cache')}
                  className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg border text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                    activeTourStep === 'apply-cache'
                      ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                      : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#090C10] text-slate-800 dark:text-zinc-200 hover:border-emerald-500 dark:hover:border-emerald-600'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Zap className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                    <span className="truncate">2. Apply Auto-Cache Fix</span>
                  </span>
                  <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
                    -85%
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="tour-step-3"
                  onClick={() => handleRunTourStep('traffic-spike')}
                  className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg border text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                    activeTourStep === 'traffic-spike'
                      ? 'border-blue-700 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-950 dark:text-blue-100'
                      : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#090C10] text-slate-800 dark:text-zinc-200 hover:border-blue-400 dark:hover:border-blue-600'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="truncate">3. Test Traffic Spike Auto-Scale</span>
                  </span>
                  <span className="font-mono text-[11px] text-blue-700 dark:text-blue-400 shrink-0 tabular-nums">
                    10x PRs
                  </span>
                </button>
              </div>

              <button
                type="button"
                data-testid="tour-reset-btn-desktop"
                onClick={handleResetTour}
                className="hidden xl:inline-flex min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#090C10] hover:bg-slate-100 dark:hover:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-200 items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Tour</span>
              </button>
            </div>
          </div>

          <div
            data-testid="sandbox-inline-alert-slot"
            className={`grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out ${
              statusAlert?.visible ? 'grid-rows-[1fr] opacity-100 mb-4' : 'grid-rows-[0fr] opacity-0 mb-0 !mt-0'
            }`}
          >
            <div className="overflow-hidden">
              <InlineStatusAlert
                alert={statusAlert}
                onDismiss={onDismissAlert}
                testId="sandbox-inline-alert"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Sticky 4-Module Workspace Switcher */}
      <div className="sticky top-14 md:top-16 z-30 bg-white/95 dark:bg-[#0B0F14]/95 backdrop-blur-md border-b border-slate-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            role="tablist"
            aria-label="Sandbox modules"
            className="flex items-center gap-2 py-2.5 overflow-x-auto no-scrollbar"
          >
            {SANDBOX_MODULES.map((mod) => {
              const Icon = mod.icon;
              const isActive = activeModule === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`sandbox-module-${mod.id}`}
                  onClick={() => onSelectModule(mod.id)}
                  className={`min-h-[44px] md:min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isActive
                      ? 'bg-blue-700 dark:bg-blue-600 text-white'
                      : 'text-slate-700 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:bg-slate-200/70 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{mod.label}</span>
                  {mod.id === 'benchmarks' && analyzerOptState.appliedCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold tabular-nums ${
                        isActive
                          ? 'bg-emerald-500/25 text-white'
                          : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                      }`}
                    >
                      +{analyzerOptState.appliedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Focused Single-Module Viewport */}
      <section className="py-6 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="sr-only">Sandbox Diagnostics &amp; Telemetry Workspace</h2>
          {activeModule === 'pipeline' && (
            <div data-testid="sandbox-panel-pipeline" className="space-y-6 pc-fade-enter">
              <BottleneckAnalyzer
                embedded
                externalPresetSignal={presetSignal}
                onOptimizationChange={setAnalyzerOptState}
                onCacheFixTriggered={() => {
                  setActiveTourStep('apply-cache');
                  applyCacheFixSideEffects();
                }}
              />

              {/* Mobile disclosure toggle so users aren't forced through extra charts on 375px */}
              <div className="md:hidden">
                <button
                  type="button"
                  onClick={() => setMobileRepoExpanded((prev) => !prev)}
                  aria-expanded={mobileRepoExpanded}
                  className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] text-xs font-semibold text-slate-900 dark:text-zinc-100 flex items-center justify-between gap-3"
                >
                  <span>Repository Sync &amp; 30-Day Build Trend ({connectedRepo.slug})</span>
                  {mobileRepoExpanded ? (
                    <ChevronUp className="w-4 h-4 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" />
                  )}
                </button>
              </div>

              <div className={mobileRepoExpanded ? 'block' : 'hidden md:block'}>
                <RepoPipelineVisualizer
                  embedded
                  connectedRepo={connectedRepo}
                  connectedAccountsCount={connectedAccountsCount}
                  onSyncRepository={onSyncRepository}
                  onOpenProviderModal={onOpenProviderModal}
                />
              </div>
            </div>
          )}

          {activeModule === 'logs' && (
            <div data-testid="sandbox-panel-logs" className="pc-fade-enter">
              <LiveLogStream
                embedded
                logs={sandboxLogs}
                onLogsChange={setSandboxLogs}
                onBuildStart={onBuildStart}
                onBuildComplete={onBuildComplete}
                onOpenYamlAnalyzer={() => onSelectModule('pipeline')}
              />
            </div>
          )}

          {activeModule === 'runners' && (
            <div
              data-testid="sandbox-panel-runners"
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pc-fade-enter"
            >
              <div className="lg:col-span-6 min-w-0">
                <AutoScalePolicyCard
                  policy={telemetry.policy}
                  setPolicy={telemetry.setPolicy}
                  evaluation={telemetry.evaluation}
                  utilization={telemetry.utilization}
                  simulatedQueueDepth={telemetry.simulatedQueueDepth}
                  loadState={telemetry.loadState}
                  savedBanner={telemetry.savedBanner}
                  onSimulateSpike={telemetry.simulateTrafficSpike}
                  onApplyPolicy={telemetry.handleApplyPolicy}
                  onResetPolicy={telemetry.handleResetPolicy}
                />
              </div>
              <div className="lg:col-span-6 min-w-0">
                <ClusterTelemetryCard
                  uptime={telemetry.uptime}
                  avgBuildTime={telemetry.avgBuildTime}
                  activeRunners={telemetry.activeRunners}
                  peakWindow={telemetry.peakWindow}
                  setPeakWindow={telemetry.setPeakWindow}
                  utilization={telemetry.utilization}
                  loadState={telemetry.loadState}
                  regionalLatencies={telemetry.regionalLatencies}
                />
              </div>
            </div>
          )}

          {activeModule === 'benchmarks' && (
            <div data-testid="sandbox-panel-benchmarks" className="space-y-6 pc-fade-enter">
              <PipelineBenchmarkRadar
                embedded
                appliedFixCount={analyzerOptState.appliedCount}
                cacheFixApplied={analyzerOptState.cacheFixApplied}
                onOpenAnalyzer={() => onSelectModule('pipeline')}
              />

              <div className="md:hidden">
                <button
                  type="button"
                  onClick={() => setMobileSquadExpanded((prev) => !prev)}
                  aria-expanded={mobileSquadExpanded}
                  className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] text-xs font-semibold text-slate-900 dark:text-zinc-100 flex items-center justify-between gap-3"
                >
                  <span>Squad Productivity Summary &amp; CSV Export</span>
                  {mobileSquadExpanded ? (
                    <ChevronUp className="w-4 h-4 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" />
                  )}
                </button>
              </div>

              <div className={mobileSquadExpanded ? 'block' : 'hidden md:block'}>
                <TeamCollaboration embedded />
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default function App() {
  const [activeNavTab, setActiveNavTab] = useState<PrimaryNavTab>('overview');
  const [sandboxModule, setSandboxModule] = useState<SandboxModuleId>('pipeline');

  const [themePreference, setThemePreference] = useState<ThemePreference>(() =>
    getStoredThemePreference(typeof window !== 'undefined' ? window.localStorage : null)
  );
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signup' | 'demo' | 'signin'>('signup');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [shortcutContextHint, setShortcutContextHint] = useState<ShortcutContextId>('global');
  const [providerModalOpen, setProviderModalOpen] = useState(false);
  const [statusAlert, setStatusAlert] = useState<InlineStatusAlertState | null>(null);
  const [heroTourSignal, setHeroTourSignal] = useState<{ step: TourStepId; nonce: number } | null>(
    null
  );

  const [providerAccounts, setProviderAccounts] =
    useState<Record<GitProvider, ProviderAccountState>>(INITIAL_PROVIDER_ACCOUNTS);
  const [connectedRepo, setConnectedRepo] = useState<ConnectedRepoPipeline>(() =>
    buildRepoPipeline('acme/web-platform', 'github')
  );

  const activeView: WorkspaceView = activeNavTab === 'sandbox' ? 'sandbox' : 'overview';
  const resolvedTheme = resolveTheme(themePreference, systemPrefersDark);
  const isDarkResolved = resolvedTheme === 'dark';

  // Auto-dismiss completed inline status alerts after 3.5 seconds
  useEffect(() => {
    if (!statusAlert?.visible || statusAlert.autoDismissMs == null) return;
    const timerId = window.setTimeout(() => {
      setStatusAlert((prev) => (prev?.id === statusAlert.id ? dismissStatusAlert(prev) : prev));
    }, statusAlert.autoDismissMs);
    return () => window.clearTimeout(timerId);
  }, [statusAlert]);

  // Live prefers-color-scheme subscription for System theme updates
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemPrefersDark(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  // Sync dark mode class, color-scheme, and persist preference in localStorage
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-transition');
    if (isDarkResolved) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.colorScheme = resolvedTheme;
    root.dataset.themePreference = themePreference;
    persistThemePreference(themePreference, window.localStorage);

    const timer = window.setTimeout(() => {
      root.classList.remove('theme-transition');
    }, 350);
    return () => window.clearTimeout(timer);
  }, [isDarkResolved, resolvedTheme, themePreference]);

  const cycleThemePreference = useCallback(() => {
    setThemePreference((prev) =>
      prev === 'light' ? 'dark' : prev === 'dark' ? 'system' : 'light'
    );
  }, []);

  const handleSelectNavTab = useCallback((tab: PrimaryNavTab) => {
    if (tab !== 'sandbox') {
      setHeroTourSignal(null);
    }
    setActiveNavTab(tab);

    if (tab === 'sandbox' || tab === 'overview') {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    const targetId = tab === 'pricing' ? 'pricing' : 'testimonials';
    window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, []);

  const handleSwitchView = useCallback(
    (view: WorkspaceView) => {
      handleSelectNavTab(view === 'sandbox' ? 'sandbox' : 'overview');
    },
    [handleSelectNavTab]
  );

  const navigateToSection = useCallback((sectionId: string) => {
    setHeroTourSignal(null);
    const mappedModule = SANDBOX_SECTION_TO_MODULE[sectionId];
    if (mappedModule) {
      setActiveNavTab('sandbox');
      setSandboxModule(mappedModule);
    } else if (sectionId === 'pricing' || sectionId === 'cost-analytics') {
      setActiveNavTab('pricing');
    } else if (sectionId === 'testimonials') {
      setActiveNavTab('stories');
    } else {
      setActiveNavTab('overview');
    }

    window.setTimeout(() => {
      const target = document.getElementById(sectionId) ?? document.getElementById('analyzer');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }, 80);
  }, []);

  const detectViewportShortcutContext = useCallback((): ShortcutContextId => {
    if (commandPaletteOpen) return 'palette';
    if (activeView === 'sandbox') {
      return sandboxModule === 'pipeline' ? 'pipelines' : 'logs';
    }
    return 'global';
  }, [activeView, commandPaletteOpen, sandboxModule]);

  const openShortcutsModal = useCallback(
    (explicitContext?: ShortcutContextId) => {
      setShortcutContextHint(explicitContext ?? detectViewportShortcutContext());
      setShortcutsModalOpen(true);
    },
    [detectViewportShortcutContext]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const keyLower = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && keyLower === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(false);
        setShortcutsModalOpen(false);
        setAuthMode('signup');
        setAuthModalOpen(true);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && keyLower === 'k') {
        e.preventDefault();
        setShortcutsModalOpen(false);
        setCommandPaletteOpen((prev) => !prev);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.altKey && keyLower === 'p') {
        e.preventDefault();
        setCommandPaletteOpen(false);
        setShortcutsModalOpen(false);
        setProviderModalOpen(true);
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey && SECTION_SHORTCUT_TARGETS[e.key]) {
        e.preventDefault();
        navigateToSection(SECTION_SHORTCUT_TARGETS[e.key]);
        return;
      }

      const targetEditable = isEditableEventTarget(
        e.target as { tagName?: string; isContentEditable?: boolean } | null
      );
      if (targetEditable) return;

      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        if (shortcutsModalOpen) {
          setShortcutsModalOpen(false);
        } else {
          const fromPalette = commandPaletteOpen;
          setCommandPaletteOpen(false);
          openShortcutsModal(fromPalette ? 'palette' : undefined);
        }
        return;
      }

      if (commandPaletteOpen || shortcutsModalOpen || authModalOpen || providerModalOpen) {
        return;
      }

      if (e.shiftKey && keyLower === 't' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        cycleThemePreference();
        return;
      }

      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        setActiveNavTab('sandbox');
        setSandboxModule('logs');
        window.setTimeout(() => {
          const searchInput = document.getElementById('log-search-input') as HTMLInputElement | null;
          if (searchInput) {
            document.getElementById('live-logs')?.scrollIntoView({ behavior: 'smooth' });
            window.setTimeout(() => searchInput.focus(), 180);
          }
        }, 80);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    activeView,
    authModalOpen,
    commandPaletteOpen,
    cycleThemePreference,
    navigateToSection,
    openShortcutsModal,
    providerModalOpen,
    shortcutsModalOpen,
  ]);

  const handleOpenAuth = (mode: 'signup' | 'demo' | 'signin') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const handleTriggerShortcutAction = useCallback(
    (actionId: NonNullable<ShortcutEntry['actionId']>) => {
      if (actionId === 'open-palette') {
        setCommandPaletteOpen(true);
      } else if (actionId === 'cycle-theme') {
        cycleThemePreference();
      } else if (actionId === 'open-auth') {
        setAuthMode('signup');
        setAuthModalOpen(true);
      } else if (actionId === 'open-providers') {
        setProviderModalOpen(true);
      }
    },
    [cycleThemePreference]
  );

  const handleBuildStart = useCallback((branch: string) => {
    setStatusAlert(createRunningStatusAlert(branch));
  }, []);

  const handleBuildComplete = useCallback(
    (outcome: 'success' | 'failure', branch: string, duration: string) => {
      setStatusAlert(createCompletedStatusAlert(outcome, branch, duration));
    },
    []
  );

  const handleDismissAlert = useCallback(() => {
    setStatusAlert((prev) => dismissStatusAlert(prev));
  }, []);

  const handleUpdateProviderAccount = useCallback(
    (provider: GitProvider, next: ProviderAccountState) => {
      setProviderAccounts((prev) => ({
        ...prev,
        [provider]: next,
      }));
    },
    []
  );

  const handleSyncRepository = useCallback(
    (provider: GitProvider, slug: string) => {
      const nextPipeline = buildRepoPipeline(slug, provider);
      setConnectedRepo(nextPipeline);
      setStatusAlert(createSyncStatusAlert(nextPipeline.slug, nextPipeline.defaultBranch));
    },
    []
  );

  const connectedAccountsCount = useMemo(
    () => Object.values(providerAccounts).filter((item) => item.connected).length,
    [providerAccounts]
  );

  const openSandboxAtTop = useCallback(() => {
    setHeroTourSignal(null);
    setSandboxModule('pipeline');
    handleSelectNavTab('sandbox');
  }, [handleSelectNavTab]);

  const handleTryInteractiveFix = useCallback(() => {
    setSandboxModule('pipeline');
    setHeroTourSignal({ step: 'inspect-slow', nonce: Date.now() });
    handleSelectNavTab('sandbox');
  }, [handleSelectNavTab]);

  const handleViewBenchmarks = useCallback(() => {
    setHeroTourSignal(null);
    setSandboxModule('benchmarks');
    handleSelectNavTab('sandbox');
  }, [handleSelectNavTab]);

  return (
    <div className="min-h-screen bg-white dark:bg-[#090C10] text-slate-900 dark:text-zinc-100 transition-colors duration-200 font-sans selection:bg-blue-700 selection:text-white relative">
      <Navbar
        activeNavTab={activeNavTab}
        onSelectNavTab={handleSelectNavTab}
        themePreference={themePreference}
        setThemePreference={setThemePreference}
        onOpenAuth={handleOpenAuth}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onOpenShortcuts={() => openShortcutsModal()}
      />

      {activeView === 'overview' ? (
        <main key="overview" className="pb-24 md:pb-0">
          <Hero
            onOpenAuth={handleOpenAuth}
            onBuildStart={handleBuildStart}
            onBuildComplete={handleBuildComplete}
            onOpenSandbox={openSandboxAtTop}
            onTryInteractiveFix={handleTryInteractiveFix}
            onViewBenchmarks={handleViewBenchmarks}
            statusAlert={statusAlert}
            onDismissAlert={handleDismissAlert}
          />
          <Features />
          <CostAnalyticsPanel />
          <Pricing onOpenAuth={handleOpenAuth} />
          <Testimonials />
          <FAQ />
        </main>
      ) : (
        <InteractiveSandboxView
          activeModule={sandboxModule}
          onSelectModule={(mod) => {
            setSandboxModule(mod);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          connectedRepo={connectedRepo}
          connectedAccountsCount={connectedAccountsCount}
          onSyncRepository={handleSyncRepository}
          onOpenProviderModal={() => setProviderModalOpen(true)}
          statusAlert={statusAlert}
          onDismissAlert={handleDismissAlert}
          onBuildStart={handleBuildStart}
          onBuildComplete={handleBuildComplete}
          onBackToOverview={() => handleSelectNavTab('overview')}
          initialTourStepSignal={heroTourSignal}
        />
      )}

      <Footer
        onNavigateToSection={navigateToSection}
        themePreference={themePreference}
        setThemePreference={setThemePreference}
        onOpenAuth={handleOpenAuth}
        onOpenShortcuts={() => openShortcutsModal()}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        mode={authMode}
      />

      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        themePreference={themePreference}
        onSelectTheme={setThemePreference}
        onOpenAuth={handleOpenAuth}
        onOpenProviderModal={() => setProviderModalOpen(true)}
        onOpenShortcuts={() => openShortcutsModal('palette')}
        onNavigateToSection={navigateToSection}
        onSwitchView={handleSwitchView}
      />

      <ShortcutsModal
        isOpen={shortcutsModalOpen}
        onClose={() => setShortcutsModalOpen(false)}
        activeContextHint={shortcutContextHint}
        onTriggerShortcutAction={handleTriggerShortcutAction}
      />

      <ServiceProviderModal
        isOpen={providerModalOpen}
        onClose={() => setProviderModalOpen(false)}
        activeProvider={connectedRepo.provider}
        activeRepoSlug={connectedRepo.slug}
        accounts={providerAccounts}
        onUpdateAccount={handleUpdateProviderAccount}
        onSyncRepository={handleSyncRepository}
      />
    </div>
  );
}

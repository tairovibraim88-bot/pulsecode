import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  Link2,
  RefreshCw,
  ShieldCheck,
  Unlink,
  X,
} from 'lucide-react';
import {
  SERVICE_PROVIDERS,
  validateRepoSlug,
  type GitProvider,
} from '../utils/workflowAnalyzer';

export interface ProviderAccountState {
  connected: boolean;
  accountHandle: string;
  webhookSynced: boolean;
  readPipelines: boolean;
  syncPullRequests: boolean;
}

interface ServiceProviderModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeProvider: GitProvider;
  activeRepoSlug: string;
  accounts: Record<GitProvider, ProviderAccountState>;
  onUpdateAccount: (provider: GitProvider, next: ProviderAccountState) => void;
  onSyncRepository: (provider: GitProvider, repoSlug: string) => void;
}

const ProviderMark: React.FC<{ provider: GitProvider; className?: string }> = ({
  provider,
  className = 'w-5 h-5',
}) => {
  if (provider === 'github') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 1.5a10.5 10.5 0 0 0-3.32 20.46c.53.1.72-.23.72-.5v-1.76c-2.92.63-3.54-1.4-3.54-1.4-.48-1.22-1.17-1.54-1.17-1.54-.95-.65.07-.64.07-.64 1.05.08 1.61 1.08 1.61 1.08.94 1.6 2.46 1.14 3.06.87.09-.68.37-1.14.67-1.4-2.33-.26-4.78-1.16-4.78-5.18 0-1.15.41-2.09 1.08-2.82-.11-.27-.47-1.33.1-2.77 0 0 .88-.28 2.89 1.08a10 10 0 0 1 5.26 0c2-1.36 2.88-1.08 2.88-1.08.58 1.44.22 2.5.11 2.77.67.73 1.08 1.67 1.08 2.82 0 4.03-2.46 4.91-4.8 5.17.38.33.71.97.71 1.96v2.9c0 .28.19.61.73.5A10.5 10.5 0 0 0 12 1.5Z" />
      </svg>
    );
  }
  if (provider === 'gitlab') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="m22.65 14.39-1.19-3.68-2.36-7.26a.57.57 0 0 0-1.09 0l-2.36 7.26H8.35L5.99 3.45a.57.57 0 0 0-1.09 0L2.54 10.71l-1.19 3.68a1.15 1.15 0 0 0 .42 1.29L12 23.11l10.23-7.43a1.15 1.15 0 0 0 .42-1.29Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M2.65 3a.85.85 0 0 0-.84.99l2.63 16.03a1.16 1.16 0 0 0 1.14.98h13.06a.86.86 0 0 0 .85-.72l2.68-16.29a.85.85 0 0 0-.84-.99Zm11.77 12.01H9.6l-1.3-6.77h7.43Z" />
    </svg>
  );
};

export const ServiceProviderModal: React.FC<ServiceProviderModalProps> = ({
  isOpen,
  onClose,
  activeProvider,
  activeRepoSlug,
  accounts,
  onUpdateAccount,
  onSyncRepository,
}) => {
  const [selectedProvider, setSelectedProvider] = useState<GitProvider>(activeProvider);
  const [accountInput, setAccountInput] = useState('');
  const [customRepo, setCustomRepo] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [syncingRepo, setSyncingRepo] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setSelectedProvider(activeProvider);
      setAccountInput(accounts[activeProvider].accountHandle);
      setCustomRepo(SERVICE_PROVIDERS[activeProvider].sampleRepos[0]);
      setErrorMsg(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, activeProvider, accounts]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelectProviderTab = (provider: GitProvider) => {
    setSelectedProvider(provider);
    setAccountInput(accounts[provider].accountHandle);
    setCustomRepo(SERVICE_PROVIDERS[provider].sampleRepos[0]);
    setErrorMsg(null);
  };

  const currentAccount = accounts[selectedProvider];
  const providerMeta = SERVICE_PROVIDERS[selectedProvider];

  const handleConnectAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedHandle = accountInput.trim() || providerMeta.defaultAccount;
    setErrorMsg(null);
    setConnecting(true);

    window.setTimeout(() => {
      onUpdateAccount(selectedProvider, {
        ...currentAccount,
        connected: true,
        accountHandle: cleanedHandle,
        webhookSynced: true,
      });
      setConnecting(false);
    }, 300);
  };

  const handleDisconnectAccount = () => {
    onUpdateAccount(selectedProvider, {
      ...currentAccount,
      connected: false,
      webhookSynced: false,
    });
  };

  const handleTriggerSync = (slugToSync: string) => {
    const check = validateRepoSlug(slugToSync);
    if (!check.valid) {
      setErrorMsg(check.error || 'Enter a valid repository slug (owner/repo).');
      return;
    }

    setErrorMsg(null);
    setSyncingRepo(check.normalized);
    window.setTimeout(() => {
      if (!currentAccount.connected) {
        onUpdateAccount(selectedProvider, {
          ...currentAccount,
          connected: true,
          accountHandle: accountInput.trim() || providerMeta.defaultAccount,
          webhookSynced: true,
        });
      }
      onSyncRepository(selectedProvider, check.normalized);
      setSyncingRepo(null);
      onClose();
    }, 300);
  };

  return (
    <div
      className="pc-fade-enter fixed inset-0 z-[115] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Service Provider Integration"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pc-panel-enter w-full max-w-2xl rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-zinc-800 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-1">
              <Link2 className="w-3.5 h-3.5" />
              <span>Service Provider Integration</span>
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-zinc-50">
              Connect GitHub, GitLab, or Bitbucket
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 mt-1">
              Link your source control provider to stream live pipeline runs, PR webhooks, and branch previews.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close service provider integration modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Provider Selector Cards */}
          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            role="tablist"
            aria-label="Git service providers"
          >
            {(['github', 'gitlab', 'bitbucket'] as const).map((provider) => {
              const meta = SERVICE_PROVIDERS[provider];
              const state = accounts[provider];
              const isSelected = selectedProvider === provider;
              return (
                <button
                  key={provider}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectProviderTab(provider)}
                  className={`p-3.5 rounded-lg border text-left transition-colors ${
                    isSelected
                      ? 'border-blue-700 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-500/10 ring-1 ring-blue-600/30'
                      : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] hover:border-slate-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        provider === 'github'
                          ? 'bg-slate-900 text-white dark:bg-zinc-800'
                          : provider === 'gitlab'
                          ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
                          : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                      }`}
                    >
                      <ProviderMark provider={provider} className="w-4 h-4" />
                    </span>
                    <span
                      className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md ${
                        state.connected
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-200/70 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {state.connected ? 'Connected' : 'Not linked'}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-zinc-50">
                    {meta.label}
                  </div>
                  <div className="text-xs font-mono text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                    {state.connected ? `@${state.accountHandle}` : 'OAuth App · 1-click'}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Account Connection Form */}
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
                  <span>{providerMeta.label} Account &amp; Permissions</span>
                  {currentAccount.connected && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Synced</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  {currentAccount.connected
                    ? providerMeta.webhookEvent
                    : `Authorize PulseCode read/webhook access for ${providerMeta.label}.`}
                </p>
              </div>

              {currentAccount.connected && (
                <button
                  type="button"
                  onClick={handleDisconnectAccount}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#11161D] hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              )}
            </div>

            <form onSubmit={handleConnectAccount} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <label htmlFor="provider-account-input" className="sr-only">
                  {providerMeta.label} workspace or organization handle
                </label>
                <input
                  id="provider-account-input"
                  type="text"
                  value={accountInput}
                  onChange={(e) => setAccountInput(e.target.value)}
                  placeholder={`${providerMeta.defaultAccount} (org or username)`}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] text-slate-900 dark:text-zinc-100 font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <button
                type="submit"
                disabled={connecting}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                {connecting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <ProviderMark provider={selectedProvider} className="w-4 h-4" />
                )}
                <span>
                  {connecting
                    ? 'Authorizing...'
                    : currentAccount.connected
                    ? `Update ${providerMeta.label} Link`
                    : `Connect ${providerMeta.label}`}
                </span>
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-slate-600 dark:text-zinc-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentAccount.readPipelines}
                  onChange={(e) =>
                    onUpdateAccount(selectedProvider, {
                      ...currentAccount,
                      readPipelines: e.target.checked,
                    })
                  }
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Stream pipeline &amp; job telemetry</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentAccount.syncPullRequests}
                  onChange={(e) =>
                    onUpdateAccount(selectedProvider, {
                      ...currentAccount,
                      syncPullRequests: e.target.checked,
                    })
                  }
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Sync PR / MR preview webhooks</span>
              </label>
            </div>
          </div>

          {/* Repository Sync Picker */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Sync {providerMeta.label} Repository to Dashboard
              </div>
              <div className="text-xs font-mono text-slate-400 dark:text-zinc-500">
                Active: {activeRepoSlug}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {providerMeta.sampleRepos.map((repoSlug) => {
                const isCurrent =
                  activeProvider === selectedProvider && activeRepoSlug === repoSlug;
                const isSyncing = syncingRepo === repoSlug;
                return (
                  <div
                    key={repoSlug}
                    className={`px-4 py-3 rounded-lg border flex flex-wrap items-center justify-between gap-3 transition-colors ${
                      isCurrent
                        ? 'border-blue-600/60 bg-blue-50/50 dark:bg-blue-500/10'
                        : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#090C10]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <GitBranch className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-mono font-semibold text-slate-900 dark:text-zinc-50 truncate">
                          {repoSlug}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-zinc-400">
                          {providerMeta.label} · main, staging, feat/edge-cache
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTriggerSync(repoSlug)}
                      disabled={syncingRepo !== null}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                        isCurrent
                          ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                          : 'bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white'
                      }`}
                    >
                      {isSyncing ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isSyncing
                          ? 'Syncing...'
                          : isCurrent
                          ? 'Re-sync Active'
                          : 'Sync Pipeline'}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Custom Repository Input */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                aria-label={`Custom ${providerMeta.label} repository slug`}
                value={customRepo}
                onChange={(e) => {
                  setCustomRepo(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={`Enter custom ${providerMeta.label} owner/repo`}
                className="flex-1 min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] text-slate-900 dark:text-zinc-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={() => handleTriggerSync(customRepo)}
                disabled={syncingRepo !== null}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#090C10] hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-900 dark:text-zinc-100 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                Sync Custom Repo
              </button>
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                {errorMsg}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 dark:bg-[#090C10] border-t border-slate-200 dark:border-zinc-800 flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Scoped read-only webhooks · Revoke anytime</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="font-semibold text-slate-700 dark:text-zinc-200 hover:underline"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

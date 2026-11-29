import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Github,
  Keyboard,
  Linkedin,
  Monitor,
  Moon,
  Sun,
  Terminal,
  Twitter,
} from 'lucide-react';
import type { ThemePreference } from '../utils/theme';

interface FooterProps {
  onNavigateToSection?: (sectionId: string) => void;
  themePreference?: ThemePreference;
  setThemePreference?: (pref: ThemePreference) => void;
  onOpenAuth?: (mode: 'signup' | 'demo' | 'signin') => void;
  onOpenShortcuts?: () => void;
}

const THEME_OPTIONS: Array<{
  id: ThemePreference;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export const Footer: React.FC<FooterProps> = ({
  onNavigateToSection,
  themePreference = 'system',
  setThemePreference,
  onOpenAuth,
  onOpenShortcuts,
}) => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setSubscribed(true);
  };

  const handleJump = (e: React.MouseEvent, sectionId: string) => {
    if (!onNavigateToSection) return;
    e.preventDefault();
    onNavigateToSection(sectionId);
  };

  return (
    <footer className="bg-slate-50 dark:bg-[#090C10] text-slate-600 dark:text-zinc-400 pt-14 pb-[max(5rem,calc(3.5rem+env(safe-area-inset-bottom)))] sm:py-16 border-t border-slate-200 dark:border-zinc-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Engineering Updates Strip */}
        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] p-6 sm:p-8 mb-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-50 mb-1">
              Subscribe to PulseCode Release Notes
            </h3>
            <p className="text-sm text-slate-600 dark:text-zinc-400">
              Monthly engineering dispatches on remote cache compaction, microVM cold starts, and runner benchmarks.
            </p>
          </div>

          <div className="w-full lg:w-auto">
            {subscribed ? (
              <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 text-sm font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>Subscribed. Confirmation dispatched to {newsletterEmail}.</span>
              </div>
            ) : (
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:max-w-[400px]"
              >
                <label htmlFor="footer-newsletter-email" className="sr-only">
                  Work email address
                </label>
                <input
                  id="footer-newsletter-email"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="alex@company.com"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#090C10] border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder-slate-400 dark:placeholder-zinc-500"
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-lg text-sm font-semibold whitespace-nowrap transition-colors inline-flex items-center justify-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <span>Subscribe</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Brand + Structured 4-Column Footer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-12">
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5 text-slate-900 dark:text-zinc-50 font-bold tracking-tight text-lg">
              <div className="w-8 h-8 rounded-lg bg-blue-700 dark:bg-blue-600 flex items-center justify-center text-white">
                <Terminal className="w-4 h-4" />
              </div>
              <span>PulseCode</span>
            </div>
            <p className="text-sm text-slate-600 dark:text-zinc-400 max-w-sm leading-relaxed">
              Deterministic bare-metal CI pipelines, ephemeral PR preview infrastructure, and static YAML optimization.
            </p>
            <a
              href="#status"
              onClick={(e) => handleJump(e, 'status')}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-white dark:bg-[#11161D] border border-slate-200 dark:border-zinc-800 text-xs text-slate-700 dark:text-zinc-300 font-mono tabular-nums hover:border-slate-300 dark:hover:border-zinc-700 transition-colors"
            >
              <span className="inline-block rounded-full h-2 w-2 bg-emerald-600 dark:bg-emerald-400 shrink-0" />
              <span>All Systems Operational · 99.99% Uptime</span>
            </a>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
            <div>
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-zinc-100 mb-4">
                Product
              </h4>
              <ul className="space-y-3 text-sm">
                <li>
                  <a href="#features" onClick={(e) => handleJump(e, 'features')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Capabilities
                  </a>
                </li>
                <li>
                  <a href="#analyzer" onClick={(e) => handleJump(e, 'analyzer')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    YAML Analyzer
                  </a>
                </li>
                <li>
                  <a href="#cost-analytics" onClick={(e) => handleJump(e, 'cost-analytics')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    ROI Calculator
                  </a>
                </li>
                <li>
                  <a href="#pricing" onClick={(e) => handleJump(e, 'pricing')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Pricing Tiers
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-zinc-100 mb-4">
                Developers
              </h4>
              <ul className="space-y-3 text-sm">
                <li>
                  <a href="#live-logs" onClick={(e) => handleJump(e, 'live-logs')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Live Sandbox
                  </a>
                </li>
                <li>
                  <a href="#status" onClick={(e) => handleJump(e, 'status')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Cluster Telemetry
                  </a>
                </li>
                <li>
                  <a href="#benchmarking" onClick={(e) => handleJump(e, 'benchmarking')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Cohort Benchmarks
                  </a>
                </li>
                <li>
                  <a href="#pipelines" onClick={(e) => handleJump(e, 'pipelines')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Repo Sync &amp; Trends
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-zinc-100 mb-4">
                Resources
              </h4>
              <ul className="space-y-3 text-sm">
                <li>
                  <a href="#testimonials" onClick={(e) => handleJump(e, 'testimonials')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Customer Stories
                  </a>
                </li>
                <li>
                  <a href="#collaboration" onClick={(e) => handleJump(e, 'collaboration')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Squad Summary
                  </a>
                </li>
                <li>
                  <a href="#faq" onClick={(e) => handleJump(e, 'faq')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Documentation &amp; FAQ
                  </a>
                </li>
                {onOpenAuth && (
                  <li>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('signin')}
                      className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                    >
                      Sign In
                    </button>
                  </li>
                )}
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-zinc-100 mb-4">
                Security
              </h4>
              <ul className="space-y-3 text-sm">
                <li>
                  <a href="#faq" onClick={(e) => handleJump(e, 'faq')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    SOC2 Type II
                  </a>
                </li>
                <li>
                  <a href="#faq" onClick={(e) => handleJump(e, 'faq')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    ISO 27001
                  </a>
                </li>
                <li>
                  <a href="#faq" onClick={(e) => handleJump(e, 'faq')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Privacy Notice
                  </a>
                </li>
                <li>
                  <a href="#faq" onClick={(e) => handleJump(e, 'faq')} className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                    Terms of Service
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Bar with Theme Switcher & Shortcuts */}
        <div className="pt-8 border-t border-slate-200 dark:border-zinc-800/80 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-zinc-500">
          <div>© {new Date().getFullYear()} PulseCode Inc. All rights reserved.</div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            {setThemePreference && (
              <div
                role="radiogroup"
                aria-label="Theme preference"
                className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D]"
              >
                {THEME_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const selected = themePreference === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={`${opt.label} theme`}
                      onClick={() => setThemePreference(opt.id)}
                      className={`min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        selected
                          ? 'bg-blue-700 dark:bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {onOpenShortcuts && (
              <button
                type="button"
                onClick={onOpenShortcuts}
                className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 text-slate-600 dark:text-zinc-400 hover:text-blue-700 dark:hover:text-zinc-100 transition-colors font-medium"
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>Shortcuts (?)</span>
              </button>
            )}

            <div className="flex items-center gap-4 pl-3 border-l border-slate-200 dark:border-zinc-800">
              <a href="https://github.com" target="_blank" rel="noreferrer" aria-label="PulseCode on GitHub" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                <Github className="w-4 h-4" />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer" aria-label="PulseCode on X" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                <Twitter className="w-4 h-4" />
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" aria-label="PulseCode on LinkedIn" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                <Linkedin className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

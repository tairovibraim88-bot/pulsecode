import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, ArrowRight, Github, Terminal } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'signup' | 'demo' | 'signin';
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, mode }) => {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSubmitted(false);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleClose = () => {
    setSubmitted(false);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setSubmitted(true);
  };

  return (
    <div
      className="pc-fade-enter fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="PulseCode authentication"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pc-panel-enter bg-white dark:bg-[#11161D] border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-md p-6 sm:p-8 relative shadow-2xl"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close modal"
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center absolute top-4 right-4 text-slate-400 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {submitted ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-zinc-50">
              {mode === 'signup'
                ? 'Welcome to PulseCode!'
                : mode === 'signin'
                ? 'Magic sign-in link sent'
                : 'Demo Request Received'}
            </h3>
            <p className="text-sm text-slate-600 dark:text-zinc-400">
              {mode === 'signup'
                ? `We’ve sent a setup link and onboarding token to ${email}.`
                : mode === 'signin'
                ? `Check ${email} for your single-use workspace sign-in link.`
                : `Our solutions engineering team will reach out to ${email} within 2 hours to schedule your live architecture walkthrough.`}
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-2 min-h-[44px] px-6 py-2.5 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition-colors"
            >
              Back to Workspace
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2 mb-2 text-blue-700 dark:text-blue-400 font-mono text-xs font-semibold uppercase tracking-wider">
              <Terminal className="w-4 h-4" />
              <span>PulseCode Workspace Portal</span>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 mb-2">
              {mode === 'signup'
                ? 'Start your 14-day free trial'
                : mode === 'signin'
                ? 'Sign in to PulseCode'
                : 'Schedule a Live Demo'}
            </h3>
            <p className="text-sm text-slate-600 dark:text-zinc-400 mb-6">
              {mode === 'signup'
                ? 'Provision bare-metal ARM64 runners and automated YAML reviews immediately.'
                : mode === 'signin'
                ? 'Access your pipelines, cache telemetry, and squad velocity metrics.'
                : 'Review dedicated VPC runner isolation and SLA guarantees with an engineer.'}
            </p>

            <button
              type="button"
              onClick={() => setSubmitted(true)}
              className="min-h-[44px] w-full py-2.5 px-4 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#090C10] hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-800 dark:text-zinc-100 font-semibold text-sm flex items-center justify-center gap-2 mb-6 transition-colors"
            >
              <Github className="w-4 h-4" />
              <span>Continue with GitHub</span>
            </button>

            <div className="relative flex items-center justify-center mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-zinc-800" />
              </div>
              <span className="relative px-3 bg-white dark:bg-[#11161D] font-mono text-[11px] uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Or with work email
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'demo' && (
                <div>
                  <label htmlFor="auth-full-name" className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-full-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              )}
              <div>
                <label htmlFor="auth-work-email" className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
                  Work Email Address
                </label>
                <input
                  id="auth-work-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@company.com"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#090C10] text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <button
                type="submit"
                className="min-h-[44px] w-full py-2.5 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <span>
                  {mode === 'signup'
                    ? 'Create Free Account'
                    : mode === 'signin'
                    ? 'Continue with Work Email'
                    : 'Request Enterprise Demo'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500 dark:text-zinc-500">
              By continuing, you agree to our Terms of Service and Privacy Policy.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

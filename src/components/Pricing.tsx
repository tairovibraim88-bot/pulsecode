import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';

interface PricingProps {
  onOpenAuth: (mode: 'signup' | 'demo') => void;
}

export const Pricing: React.FC<PricingProps> = ({ onOpenAuth }) => {
  const [isAnnual, setIsAnnual] = useState(true);

  const tiers = [
    {
      name: 'Hobby',
      tagline: 'For individual engineers and early prototypes.',
      monthlyPrice: 0,
      annualPrice: 0,
      popular: false,
      features: [
        'Up to 3 team members',
        '500 CI build minutes / month',
        'Community support',
        'Standard GitHub integration',
        '1 Preview Environment',
      ],
      cta: 'Start Free',
      mode: 'signup' as const,
    },
    {
      name: 'Pro',
      tagline: 'For high-throughput product teams shipping daily.',
      monthlyPrice: 49,
      annualPrice: 39,
      popular: true,
      features: [
        'Up to 20 team members',
        '10,000 CI build minutes / month',
        'Semantic Security & Review Bot',
        'Unlimited Preview Environments',
        'YAML Bottleneck Analyzer',
        'Priority email & Slack support',
      ],
      cta: 'Start 14-Day Free Trial',
      mode: 'signup' as const,
    },
    {
      name: 'Enterprise',
      tagline: 'For regulated organizations requiring dedicated compute.',
      monthlyPrice: 199,
      annualPrice: 159,
      popular: false,
      features: [
        'Unlimited team members',
        'Unlimited CI build minutes',
        'Dedicated bare-metal runners',
        'Custom SSO & SAML enforcement',
        'Enterprise Secret Vault & IAM',
        '24/7 Phone & Slack SLA support',
      ],
      cta: 'Contact Sales',
      mode: 'demo' as const,
    },
  ];

  return (
    <section
      id="pricing"
      className="py-16 lg:py-24 bg-white dark:bg-[#090C10] transition-colors border-b border-slate-200 dark:border-zinc-800/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-400 mb-3">
              Transparent Compute Pricing
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 mb-3 text-balance">
              Pay for compute you use, not CI runner overhead
            </h2>
            <p className="text-base text-slate-600 dark:text-zinc-400">
              Predictable tier allocations with per-second ARM64 billing and zero seat surprises.
            </p>
          </div>

          {/* Monthly vs Annual Toggle */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#11161D] border border-slate-200 dark:border-zinc-800 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setIsAnnual(false)}
              className={`min-h-[44px] sm:min-h-[36px] px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                !isAnnual
                  ? 'bg-blue-700 dark:bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setIsAnnual(true)}
              className={`min-h-[44px] sm:min-h-[36px] px-4 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isAnnual
                  ? 'bg-blue-700 dark:bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Annual Billing</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                  isAnnual
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                }`}
              >
                Save 20%
              </span>
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {tiers.map((tier) => {
            const price = isAnnual ? tier.annualPrice : tier.monthlyPrice;
            return (
              <div
                key={tier.name}
                className={`relative h-full rounded-xl bg-white dark:bg-[#11161D] p-7 flex flex-col justify-between transition-colors ${
                  tier.popular
                    ? 'border-2 border-blue-700 dark:border-blue-500 shadow-sm'
                    : 'border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-zinc-50">{tier.name}</h3>
                    {tier.popular && (
                      <span className="px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-400 font-mono text-[11px] font-semibold uppercase tracking-wider">
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-zinc-400 mb-6 min-h-[40px]">
                    {tier.tagline}
                  </p>

                  <div className="flex items-baseline gap-1.5 mb-6">
                    <span className="text-4xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 font-mono tabular-nums">
                      ${price}
                    </span>
                    <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">
                      / month {price > 0 && (isAnnual ? '· billed annually' : '· billed monthly')}
                    </span>
                  </div>

                  <div className="space-y-3 mb-8 pt-6 border-t border-slate-200 dark:border-zinc-800">
                    <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-3">
                      Included capabilities
                    </div>
                    {tier.features.map((feat, fIdx) => (
                      <div key={fIdx} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-zinc-300">
                        <Check className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAuth(tier.mode)}
                  className={`min-h-[44px] w-full py-2.5 rounded-lg font-semibold text-sm transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    tier.popular
                      ? 'bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white'
                      : 'bg-slate-100 dark:bg-[#0D1117] hover:bg-slate-200 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100'
                  }`}
                >
                  <span>{tier.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

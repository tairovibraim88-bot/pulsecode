import React, { useState } from 'react';
import { Star } from 'lucide-react';

type StoryCategory = 'all' | 'engineering' | 'devops' | 'startup';

const STORY_FILTERS: Array<{ id: StoryCategory; label: string }> = [
  { id: 'all', label: 'All Stories' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'devops', label: 'DevOps & Infra' },
  { id: 'startup', label: 'Startups' },
];

const TESTIMONIALS = [
  {
    id: 'sarah-lin',
    name: 'Sarah Lin',
    role: 'VP of Engineering',
    company: 'Vercel Ecosystem Partner',
    category: 'engineering' as const,
    content:
      'PulseCode cut our CI build times by 72%. The automated review runner surfaces regression edges before our staff engineers open the diff.',
    metric: '72% faster PR merge',
  },
  {
    id: 'marcus-vance',
    name: 'Marcus Vance',
    role: 'Lead DevOps Architect',
    company: 'Fintech Scale',
    category: 'devops' as const,
    content:
      'Ephemeral preview environments and the encrypted secret vault replaced four brittle scripts. We ship 40 microservices on one pipeline schema.',
    metric: '0 compliance incidents',
  },
  {
    id: 'elena-rostova',
    name: 'Elena Rostova',
    role: 'CTO & Co-founder',
    company: 'DevScale AI',
    category: 'startup' as const,
    content:
      'We wanted deterministic, bare-metal CI speed without staffing a dedicated build-infra squad. PulseCode gave us sub-minute PR checks on day one.',
    metric: '45 eng hrs saved/mo',
  },
  {
    id: 'david-chen',
    name: 'David Chen',
    role: 'Principal Software Engineer',
    company: 'CloudFlow Corp',
    category: 'engineering' as const,
    content:
      'The YAML Bottleneck Analyzer pinpointed a serial database lock inside our integration stage that had cost us 4 minutes per commit.',
    metric: '0 flaky E2E retries',
  },
];

export const Testimonials: React.FC = () => {
  const [filter, setFilter] = useState<StoryCategory>('all');

  const filteredTestimonials =
    filter === 'all' ? TESTIMONIALS : TESTIMONIALS.filter((t) => t.category === filter);

  return (
    <section
      id="testimonials"
      className="py-16 lg:py-24 bg-white dark:bg-[#090C10] transition-colors border-t border-slate-200 dark:border-zinc-800/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-400 mb-3">
              Customer Proof &amp; Production Telemetry
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 mb-3">
              Verified results from engineering organizations
            </h2>
            <p className="text-base text-slate-600 dark:text-zinc-400">
              Filter case studies by engineering discipline to inspect measured delivery gains.
            </p>
          </div>

          {/* Filter Segmented Control */}
          <div
            role="group"
            aria-label="Filter customer stories"
            data-testid="story-filter-bar"
            className="flex flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar whitespace-nowrap w-full lg:w-auto max-w-full px-2 py-1.5 bg-slate-100 dark:bg-[#11161D] rounded-lg border border-slate-200 dark:border-zinc-800"
          >
            {STORY_FILTERS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(item.id)}
                  className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    active
                      ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-sm'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredTestimonials.map((t) => (
            <article
              key={t.id}
              className="p-6 sm:p-7 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-[#11161D] flex flex-col justify-between transition-colors hover:border-slate-300 dark:hover:border-zinc-700"
            >
              <div>
                <div className="flex items-center gap-1 text-blue-700 dark:text-blue-400 mb-4" aria-label="5 out of 5 rating">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                <p className="text-slate-800 dark:text-zinc-200 text-base leading-relaxed mb-6">
                  &ldquo;{t.content}&rdquo;
                </p>
              </div>

              <div className="pt-5 border-t border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-zinc-50 text-sm">{t.name}</h3>
                  <div className="text-xs text-slate-500 dark:text-zinc-400">
                    {t.role} · {t.company}
                  </div>
                </div>
                <div className="px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 text-xs font-mono font-semibold tabular-nums">
                  {t.metric}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

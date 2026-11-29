import React, { useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';

export const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [searchQuery, setSearchQuery] = useState('');

  const faqs = [
    {
      question: 'How does PulseCode integrate with GitHub and GitLab?',
      answer:
        'PulseCode connects via native GitHub Apps and GitLab webhooks in under 60 seconds. Once authorized, push and pull-request events trigger isolated builds automatically with zero manual webhook wiring.',
    },
    {
      question: 'Is source code and build environment data isolated?',
      answer:
        'Yes. PulseCode is SOC2 Type II and ISO 27001 certified. Every pipeline step executes inside an ephemeral Firecracker microVM destroyed immediately after completion, and private repositories are never used for model training.',
    },
    {
      question: 'Can I migrate existing GitHub Actions workflows?',
      answer:
        'Yes. PulseCode parses standard `.github/workflows/*.yml` definitions directly and flags serial bottlenecks, missing dependency caches, and shard opportunities inside the YAML Analyzer.',
    },
    {
      question: 'How do ephemeral preview environments work?',
      answer:
        'Every pull request provisions an isolated preview route over TLS with scoped environment variables and teardown upon merge or branch deletion.',
    },
    {
      question: 'What happens if a workspace exceeds monthly build minutes?',
      answer:
        'Active pipelines are never aborted mid-run. Workspace admins receive threshold alerts and can enable burst compute at $0.008/minute or adjust tier limits instantly.',
    },
    {
      question: 'Do you support self-hosted or air-gapped enterprise runners?',
      answer:
        'Yes. Enterprise plans support private VPC runners across AWS, GCP, Azure, or on-premise Kubernetes clusters with mTLS control-plane peering.',
    },
  ];

  const filteredFaqs = faqs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <section
      id="faq"
      className="py-16 lg:py-24 bg-slate-50 dark:bg-[#0B0F14] transition-colors border-t border-slate-200 dark:border-zinc-800/80"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-12">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-400 mb-3">
            Architecture &amp; Compliance FAQ
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-base text-slate-600 dark:text-zinc-400 mb-8">
            Technical details on runner isolation, workflow migration, security certifications, and billing.
          </p>

          {/* Search Input */}
          <div className="relative max-w-md mx-auto">
            <label htmlFor="faq-search-input" className="sr-only">
              Search frequently asked questions
            </label>
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-zinc-500" />
            <input
              id="faq-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions (e.g. SOC2, YAML, runners)..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-lg bg-white dark:bg-[#11161D] border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {/* FAQ Accordion List */}
        <div className="space-y-3">
          {filteredFaqs.length === 0 ? (
            <div className="text-center py-12 text-sm text-slate-500 dark:text-zinc-400">
              No matching questions found. Try searching with different keywords.
            </div>
          ) : (
            filteredFaqs.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={faq.question}
                  className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#11161D] overflow-hidden transition-colors hover:border-slate-300 dark:hover:border-zinc-700"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full min-h-[44px] px-6 py-4 text-left flex items-center justify-between gap-4 font-semibold text-slate-900 dark:text-zinc-100 hover:text-blue-700 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
                  >
                    <span className="text-sm sm:text-base">{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 dark:text-zinc-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-blue-700 dark:text-blue-400' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-slate-600 dark:text-zinc-400 text-sm leading-relaxed border-t border-slate-100 dark:border-zinc-800/80 pt-3.5">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
};

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Users } from 'lucide-react';
import { EVENT_CATEGORIES, EventCategory, SrcEvent } from '../types';
import { PageRoute } from '../lib/router';

interface PastEventsPageProps {
  events: SrcEvent[];
  navigate: (route: PageRoute) => void;
}

function formatReadableDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const ArchiveCover: React.FC<{ src?: string; title: string; category: string }> = ({
  src,
  title,
  category,
}) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#EEF2F7] to-[#E5EBF3] flex flex-col items-center justify-center p-6 text-center">
        <span className="font-mono text-xs uppercase tracking-widest text-[#9A6B16] mb-2">
          {category}
        </span>
        <span className="font-serif text-lg text-[#1B3A6B]">{title}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
    />
  );
};

export const PastEventsPage: React.FC<PastEventsPageProps> = ({
  events,
  navigate,
}) => {
  const [pastFilter, setPastFilter] = useState<'All' | EventCategory>('All');

  const pastEvents = useMemo(() => {
    return events
      .filter((e) => e.status === 'past')
      .filter((e) => pastFilter === 'All' || e.category === pastFilter)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [events, pastFilter]);

  const availableCategories = useMemo(() => {
    const present = new Set(
      events.filter((e) => e.status === 'past').map((e) => e.category)
    );
    return EVENT_CATEGORIES.filter((c) => present.has(c));
  }, [events]);

  return (
    <div>
      {/* Page Header */}
      <section className="pt-12 pb-10 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] mb-3">
              Institutional Chronicle · Past Milestones
            </p>
            <h1 className="font-serif text-4xl lg:text-5xl font-medium text-[#171C26] text-balance mb-4">
              Past Events & Campus Impact Archive
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              A documented record of parliamentary sessions, cultural festivals,
              community outreach campaigns, and student society milestones organized
              by JIT SRC.
            </p>
          </div>

          {availableCategories.length > 1 && (
            <div
              role="tablist"
              aria-label="Filter past events by category"
              className="flex items-center flex-wrap gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-end"
            >
              {(['All', ...availableCategories] as const).map((cat) => {
                const active = pastFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPastFilter(cat)}
                    className={`relative px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? 'text-[#171C26]' : 'text-slate-600 hover:text-[#171C26]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="past-page-filter"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-white rounded-md shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Past Events Grid */}
      <section className="py-16 lg:py-20 bg-[#FAFAF8]">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          {pastEvents.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <h2 className="font-serif text-xl text-[#171C26] mb-2">
                No archived events match this filter
              </h2>
              <button
                type="button"
                onClick={() => setPastFilter('All')}
                className="mt-2 px-4 py-2 text-xs font-semibold text-white bg-[#1B3A6B] rounded-lg cursor-pointer"
              >
                Show All Archived Events
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {pastEvents.map((ev, index) => (
                <motion.article
                  key={ev.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: index * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  onClick={() => navigate({ name: 'event', eventId: ev.id })}
                  className="group bg-white border border-slate-200/90 rounded-xl overflow-hidden flex flex-col cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:border-[#1B3A6B]/35 hover:shadow-lg"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                    <ArchiveCover
                      src={ev.coverImage}
                      title={ev.title}
                      category={ev.category}
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                      <span className="font-medium text-[#1B3A6B]">{ev.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatReadableDate(ev.date)}
                      </span>
                      {ev.attendeesCount ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Users className="w-3 h-3" />
                            {ev.attendeesCount}
                          </span>
                        </>
                      ) : null}
                    </div>

                    <h2 className="font-serif text-xl font-medium text-[#171C26] leading-snug mb-2.5 group-hover:text-[#1B3A6B] transition-colors">
                      {ev.title}
                    </h2>

                    <p className="text-sm text-slate-600 leading-relaxed mb-4">
                      {ev.summary}
                    </p>

                    {ev.highlights && ev.highlights.length > 0 && (
                      <ul className="pt-4 border-t border-slate-100 space-y-1.5 mb-4">
                        {ev.highlights.slice(0, 3).map((item, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#1B3A6B] shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-auto pt-3 flex items-center justify-between text-xs font-semibold text-[#1B3A6B]">
                      <span>Read Full Event Report</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

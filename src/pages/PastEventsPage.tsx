import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Users } from 'lucide-react';
import { EVENT_CATEGORIES, EventCategory, SrcEvent } from '../types';
import { PageRoute } from '../lib/router';
import { TiltCard } from '../components/TiltCard';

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
      <div className="w-full h-full bg-gradient-to-br from-[#EEF2F7] to-[#E5EBF3] dark:from-[#162033] dark:to-[#111827] flex flex-col items-center justify-center p-6 text-center">
        <span className="font-mono text-xs uppercase tracking-widest text-[#9A6B16] dark:text-[#E2B354] mb-2">
          {category}
        </span>
        <span className="font-serif text-lg text-[#1B3A6B] dark:text-[#60A5FA]">
          {title}
        </span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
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
      <section className="pt-10 pb-8 sm:pt-12 sm:pb-10 bg-white dark:bg-[#0D1424] border-b border-slate-200/80 dark:border-slate-800 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] dark:text-[#E2B354] mb-3">
              Institutional Chronicle · Past Milestones
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#171C26] dark:text-slate-50 text-balance mb-4">
              Past Events & Campus Impact Archive
            </h1>
            <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              A documented record of parliamentary sessions, cultural festivals,
              community outreach campaigns, and student society milestones organized
              by JIT SRC.
            </p>
          </div>

          {availableCategories.length > 1 && (
            <div className="w-full lg:w-auto overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
              <div
                role="tablist"
                aria-label="Filter past events by category"
                className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#111827] border border-transparent dark:border-slate-800 rounded-xl"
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
                      className={`relative min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'text-[#171C26] dark:text-slate-50'
                          : 'text-slate-600 dark:text-slate-400 hover:text-[#171C26] dark:hover:text-slate-200'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="past-page-filter"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 bg-white dark:bg-[#1E293B] rounded-lg shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Past Events Grid */}
      <section className="py-12 sm:py-16 lg:py-20 bg-[#FAFAF8] dark:bg-[#0A0F1A] transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {pastEvents.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 sm:p-12 text-center">
              <h2 className="font-serif text-xl text-[#171C26] dark:text-slate-50 mb-2">
                No archived events match this filter
              </h2>
              <button
                type="button"
                onClick={() => setPastFilter('All')}
                className="mt-2 min-h-[44px] px-5 py-2.5 text-xs font-semibold text-white bg-[#1B3A6B] dark:bg-[#2B5BB5] rounded-xl cursor-pointer"
              >
                Show All Archived Events
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {pastEvents.map((ev, index) => (
                <motion.div
                  key={ev.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: index * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  <TiltCard
                    onClick={() => navigate({ name: 'event', eventId: ev.id })}
                    className="group h-full bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-colors duration-200 hover:border-[#1B3A6B]/35 dark:hover:border-sky-400/40 hover:shadow-xl"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-900">
                      <ArchiveCover
                        src={ev.coverImage}
                        title={ev.title}
                        category={ev.category}
                      />
                    </div>
                    <div className="p-5 sm:p-6 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                        <span className="font-medium text-[#1B3A6B] dark:text-[#60A5FA]">
                          {ev.category}
                        </span>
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

                      <h2 className="font-serif text-xl font-medium text-[#171C26] dark:text-slate-50 leading-snug mb-2.5 group-hover:text-[#1B3A6B] dark:group-hover:text-[#60A5FA] transition-colors">
                        {ev.title}
                      </h2>

                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                        {ev.summary}
                      </p>

                      {ev.highlights && ev.highlights.length > 0 && (
                        <ul className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5 mb-4">
                          {ev.highlights.slice(0, 3).map((item, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#1B3A6B] dark:text-[#60A5FA] shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="mt-auto pt-3 flex items-center justify-between text-xs font-semibold text-[#1B3A6B] dark:text-[#60A5FA]">
                        <span>Read Full Event Report</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                  </TiltCard>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

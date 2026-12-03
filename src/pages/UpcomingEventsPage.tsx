import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  ClipboardList,
  FileSpreadsheet,
  MapPin,
} from 'lucide-react';
import {
  EVENT_CATEGORIES,
  EventCategory,
  RegistrationForm,
  SrcEvent,
} from '../types';
import { PageRoute } from '../lib/router';
import { TiltCard } from '../components/TiltCard';

interface UpcomingEventsPageProps {
  events: SrcEvent[];
  formsByEvent: Record<string, RegistrationForm[]>;
  loading: boolean;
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

const EventCover: React.FC<{ src?: string; title: string; category: string }> = ({
  src,
  title,
  category,
}) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#EEF2F7] via-[#F7F8FA] to-[#E5EBF3] dark:from-[#162033] dark:via-[#111827] dark:to-[#0E1626] flex flex-col items-center justify-center p-6 text-center">
        <span className="font-mono text-xs uppercase tracking-widest text-[#9A6B16] dark:text-[#E2B354] mb-2">
          {category}
        </span>
        <span className="font-serif text-lg text-[#1B3A6B] dark:text-[#60A5FA] max-w-[240px]">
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

export const UpcomingEventsPage: React.FC<UpcomingEventsPageProps> = ({
  events,
  formsByEvent,
  loading,
  navigate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | EventCategory>('All');

  const upcomingEvents = useMemo(() => {
    return events
      .filter((e) => e.status === 'upcoming')
      .filter((e) => selectedCategory === 'All' || e.category === selectedCategory)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [events, selectedCategory]);

  const availableCategories = useMemo(() => {
    const present = new Set(
      events.filter((e) => e.status === 'upcoming').map((e) => e.category)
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
              Upcoming Events & Event Registration
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#171C26] dark:text-slate-50 text-balance mb-4">
              Upcoming Campus Forums & Registrations
            </h1>
            <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Open an event below to review its schedule and submit any attached
              registration track—such as Team Entries, Workshop Passes, or Volunteer
              Applications.
            </p>
          </div>

          {availableCategories.length > 1 && (
            <div className="w-full lg:w-auto overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
              <div
                role="tablist"
                aria-label="Filter upcoming events by category"
                className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#111827] border border-transparent dark:border-slate-800 rounded-xl"
              >
                {(['All', ...availableCategories] as const).map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={`relative min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'text-[#171C26] dark:text-slate-50'
                          : 'text-slate-600 dark:text-slate-400 hover:text-[#171C26] dark:hover:text-slate-200'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="upcoming-page-filter"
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

      {/* Upcoming Events Grid */}
      <section className="py-12 sm:py-16 lg:py-20 bg-[#FAFAF8] dark:bg-[#0A0F1A] transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800" />
                  <div className="p-6 space-y-3">
                    <div className="h-3 w-28 bg-slate-100 dark:bg-slate-800 rounded" />
                    <div className="h-6 w-4/5 bg-slate-100 dark:bg-slate-800 rounded" />
                    <div className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : upcomingEvents.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 sm:p-12 text-center">
              <h2 className="font-serif text-2xl text-[#171C26] dark:text-slate-50 mb-2">
                No upcoming events found in this category
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-5">
                Select another category or browse our archive of past SRC initiatives.
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className="min-h-[44px] px-5 py-2.5 text-xs font-semibold text-white bg-[#1B3A6B] dark:bg-[#2B5BB5] rounded-xl hover:bg-[#132B52] cursor-pointer"
              >
                Show All Upcoming Events
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {upcomingEvents.map((ev, index) => {
                const eventForms = formsByEvent[ev.id] || [];
                const openForms = eventForms.filter((f) => f.isOpen);
                const hasLinkedSheet = eventForms.some((f) => Boolean(f.googleSheetId));

                return (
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
                    <TiltCard className="group h-full bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col transition-colors duration-200 hover:border-[#1B3A6B]/35 dark:hover:border-sky-400/40 hover:shadow-xl">
                      <div
                        onClick={() => navigate({ name: 'event', eventId: ev.id })}
                        className="aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-900 cursor-pointer"
                      >
                        <EventCover
                          src={ev.coverImage}
                          title={ev.title}
                          category={ev.category}
                        />
                      </div>

                      <div className="p-5 sm:p-6 flex-1 flex flex-col">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2.5 flex-wrap">
                          <span className="font-medium text-[#9A6B16] dark:text-[#E2B354]">
                            {ev.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatReadableDate(ev.date)}
                          </span>
                          {ev.featured && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-[#1B3A6B] dark:text-[#60A5FA]">
                                Featured
                              </span>
                            </>
                          )}
                        </div>

                        <h2 className="font-serif text-xl font-medium text-[#171C26] dark:text-slate-50 leading-snug mb-2.5 group-hover:text-[#1B3A6B] dark:group-hover:text-[#60A5FA] transition-colors">
                          <button
                            type="button"
                            onClick={() => navigate({ name: 'event', eventId: ev.id })}
                            className="text-left cursor-pointer"
                          >
                            {ev.title}
                          </button>
                        </h2>

                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5 line-clamp-3">
                          {ev.summary}
                        </p>

                        <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400 pb-5 mb-5 border-b border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                            <span className="truncate">{ev.venue}</span>
                          </div>
                          {ev.time && (
                            <div className="flex items-center gap-2">
                              <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                              <span>{ev.time}</span>
                            </div>
                          )}
                        </div>

                        <div className="mt-auto space-y-3">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                              <ClipboardList className="w-3.5 h-3.5 text-[#1B3A6B] dark:text-[#60A5FA]" />
                              {openForms.length}{' '}
                              {openForms.length === 1
                                ? 'Registration Form Open'
                                : 'Registration Forms Open'}
                            </span>
                            {hasLinkedSheet && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                <FileSpreadsheet className="w-3.5 h-3.5" />
                                Sheet Linked
                              </span>
                            )}
                          </div>

                          {openForms.length > 0 && (
                            <div className="space-y-2">
                              {openForms.slice(0, 3).map((form) => (
                                <button
                                  key={form.id}
                                  type="button"
                                  onClick={() =>
                                    navigate({
                                      name: 'event',
                                      eventId: ev.id,
                                      formId: form.id,
                                    })
                                  }
                                  className="w-full min-h-[40px] flex items-center justify-between gap-2 px-3 py-2 text-left text-xs bg-[#FAFAF8] dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-200 hover:border-[#1B3A6B]/45 dark:hover:border-sky-400/50 hover:bg-[#1B3A6B]/[0.04] dark:hover:bg-sky-500/10 hover:text-[#1B3A6B] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                                >
                                  <span className="truncate font-medium">
                                    {form.title}
                                  </span>
                                  <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                                    {form.formType}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => navigate({ name: 'event', eventId: ev.id })}
                            className="btn-sheen mt-2 w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1B3A6B] dark:bg-[#2B5BB5] rounded-xl hover:bg-[#132B52] dark:hover:bg-[#3B6FD4] transition-colors cursor-pointer"
                          >
                            <span>
                              {openForms.length > 0
                                ? 'Open Event & Register'
                                : 'View Event Details'}
                            </span>
                            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                          </button>
                        </div>
                      </div>
                    </TiltCard>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

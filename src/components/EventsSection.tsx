import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  MapPin,
  Users,
} from 'lucide-react';
import {
  EVENT_CATEGORIES,
  EventCategory,
  RegistrationForm,
  SrcEvent,
} from '../types';

interface EventsSectionProps {
  events: SrcEvent[];
  formsByEvent: Record<string, RegistrationForm[]>;
  loading: boolean;
  onSelectEvent: (event: SrcEvent, defaultFormId?: string) => void;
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

const EventImage: React.FC<{ src?: string; title: string; category: string }> = ({
  src,
  title,
  category,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#EEF2F7] via-[#F7F8FA] to-[#E5EBF3] flex flex-col items-center justify-center p-6 text-center">
        <span className="font-mono text-xs uppercase tracking-widest text-[#9A6B16] mb-2">
          {category}
        </span>
        <span className="font-serif text-lg text-[#1B3A6B] max-w-[240px]">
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
      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
    />
  );
};

export const EventsSection: React.FC<EventsSectionProps> = ({
  events,
  formsByEvent,
  loading,
  onSelectEvent,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | EventCategory>('All');
  const [pastFilter, setPastFilter] = useState<'All' | EventCategory>('All');

  const upcomingEvents = useMemo(() => {
    return events
      .filter((e) => e.status === 'upcoming')
      .filter((e) => selectedCategory === 'All' || e.category === selectedCategory)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [events, selectedCategory]);

  const pastEvents = useMemo(() => {
    return events
      .filter((e) => e.status === 'past')
      .filter((e) => pastFilter === 'All' || e.category === pastFilter)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [events, pastFilter]);

  const availableUpcomingCategories = useMemo(() => {
    const present = new Set(
      events.filter((e) => e.status === 'upcoming').map((e) => e.category)
    );
    return EVENT_CATEGORIES.filter((c) => present.has(c));
  }, [events]);

  const availablePastCategories = useMemo(() => {
    const present = new Set(
      events.filter((e) => e.status === 'past').map((e) => e.category)
    );
    return EVENT_CATEGORIES.filter((c) => present.has(c));
  }, [events]);

  return (
    <>
      {/* UPCOMING EVENTS & MULTI-FORM REGISTRATION */}
      <section id="upcoming-events" className="py-20 lg:py-28 bg-[#FAFAF8] border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] mb-3">
                02 · Upcoming Calendar & Open Registrations
              </p>
              <h2 className="font-serif text-3xl lg:text-[2.5rem] font-medium leading-[1.15] text-[#171C26] text-balance">
                Upcoming Forums, Competitions & Campus Initiatives
              </h2>
              <p className="text-sm lg:text-base text-slate-600 mt-3 leading-relaxed">
                Select an upcoming event to inspect its schedule and submit any
                linked registration track—from participant entries to workshop passes
                and volunteer squads.
              </p>
            </div>

            {/* Interactive Category Filter Bar */}
            {availableUpcomingCategories.length > 1 && (
              <div
                role="tablist"
                aria-label="Filter upcoming events by category"
                className="flex items-center flex-wrap gap-1 p-1 bg-slate-200/65 rounded-lg self-start lg:self-end"
              >
                {(['All', ...availableUpcomingCategories] as const).map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={`relative px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'text-[#171C26]'
                          : 'text-slate-600 hover:text-[#171C26]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="upcoming-filter-indicator"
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

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-slate-100" />
                  <div className="p-6 space-y-3">
                    <div className="h-3 w-32 bg-slate-100 rounded" />
                    <div className="h-6 w-4/5 bg-slate-100 rounded" />
                    <div className="h-4 w-full bg-slate-100 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : upcomingEvents.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <p className="font-serif text-xl text-[#171C26] mb-2">
                No upcoming events in this category
              </p>
              <p className="text-sm text-slate-600">
                Try switching categories or check back soon for new announcements from JIT SRC.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {upcomingEvents.map((ev, index) => {
                const eventForms = formsByEvent[ev.id] || [];
                const openForms = eventForms.filter((f) => f.isOpen);

                return (
                  <motion.article
                    key={ev.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{
                      duration: 0.45,
                      delay: index * 0.06,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group bg-white border border-slate-200/90 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:border-[#1B3A6B]/35 hover:shadow-lg"
                  >
                    <div
                      onClick={() => onSelectEvent(ev)}
                      className="aspect-[4/3] overflow-hidden bg-slate-100 cursor-pointer relative"
                    >
                      <EventImage
                        src={ev.coverImage}
                        title={ev.title}
                        category={ev.category}
                      />
                    </div>

                    <div className="p-6 flex-1 flex flex-col">
                      {/* Unboxed clean metadata line (Zero-Pill Discipline) */}
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-2.5 flex-wrap">
                        <span className="font-medium text-[#9A6B16]">{ev.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatReadableDate(ev.date)}
                        </span>
                        {ev.featured && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#1B3A6B]">Featured</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-serif text-xl font-medium text-[#171C26] leading-snug mb-2.5 group-hover:text-[#1B3A6B] transition-colors">
                        <button
                          type="button"
                          onClick={() => onSelectEvent(ev)}
                          className="text-left cursor-pointer"
                        >
                          {ev.title}
                        </button>
                      </h3>

                      <p className="text-sm text-slate-600 leading-relaxed mb-5 line-clamp-3">
                        {ev.summary}
                      </p>

                      {/* Venue & Time */}
                      <div className="space-y-1.5 text-xs text-slate-500 pb-5 mb-5 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{ev.venue}</span>
                        </div>
                        {ev.time && (
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{ev.time}</span>
                          </div>
                        )}
                      </div>

                      {/* Attached Registration Forms Preview */}
                      <div className="mt-auto space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                            <ClipboardList className="w-3.5 h-3.5 text-[#1B3A6B]" />
                            {openForms.length}{' '}
                            {openForms.length === 1
                              ? 'Registration Form Open'
                              : 'Registration Forms Open'}
                          </span>
                        </div>

                        {openForms.length > 0 && (
                          <div className="space-y-1.5">
                            {openForms.slice(0, 3).map((form) => (
                              <button
                                key={form.id}
                                type="button"
                                onClick={() => onSelectEvent(ev, form.id)}
                                className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs bg-[#FAFAF8] border border-slate-200/80 rounded-lg text-slate-700 hover:border-[#1B3A6B]/45 hover:bg-[#1B3A6B]/[0.04] hover:text-[#1B3A6B] transition-colors cursor-pointer"
                              >
                                <span className="truncate font-medium">
                                  {form.title}
                                </span>
                                <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                                  {form.formType}
                                </span>
                              </button>
                            ))}
                            {openForms.length > 3 && (
                              <p className="text-[11px] text-slate-500 pl-1">
                                +{openForms.length - 3} more registration{' '}
                                {openForms.length - 3 === 1 ? 'form' : 'forms'} available
                              </p>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => onSelectEvent(ev)}
                          className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1B3A6B] rounded-lg hover:bg-[#132B52] transition-colors cursor-pointer"
                        >
                          <span>
                            {openForms.length > 0
                              ? 'Open Registration Forms'
                              : 'View Event Details'}
                          </span>
                          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* PAST EVENTS ARCHIVE */}
      <section id="past-events" className="py-20 lg:py-28 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] mb-3">
                03 · Institutional Chronicle & Past Milestones
              </p>
              <h2 className="font-serif text-3xl lg:text-[2.5rem] font-medium leading-[1.15] text-[#171C26] text-balance">
                Archive of Past SRC Events & Campus Outcomes
              </h2>
              <p className="text-sm lg:text-base text-slate-600 mt-3 leading-relaxed">
                A record of parliamentary assemblies, cultural showcases, civic
                outreach programs, and society initiatives delivered by JIT SRC.
              </p>
            </div>

            {availablePastCategories.length > 1 && (
              <div
                role="tablist"
                aria-label="Filter past events by category"
                className="flex items-center flex-wrap gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-end"
              >
                {(['All', ...availablePastCategories] as const).map((cat) => {
                  const active = pastFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPastFilter(cat)}
                      className={`relative px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'text-[#171C26]'
                          : 'text-slate-600 hover:text-[#171C26]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="past-filter-indicator"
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

          {pastEvents.length === 0 ? (
            <div className="bg-[#FAFAF8] border border-slate-200 rounded-xl p-10 text-center">
              <p className="font-serif text-lg text-[#171C26]">
                No archived events match this filter yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
              {pastEvents.map((ev, index) => (
                <motion.article
                  key={ev.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{
                    duration: 0.45,
                    delay: index * 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  onClick={() => onSelectEvent(ev)}
                  className="group bg-[#FAFAF8] border border-slate-200/90 rounded-xl overflow-hidden flex flex-col cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:bg-white hover:border-[#1B3A6B]/30 hover:shadow-md"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                    <EventImage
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

                    <h3 className="font-serif text-lg font-medium text-[#171C26] leading-snug mb-2.5 group-hover:text-[#1B3A6B] transition-colors">
                      {ev.title}
                    </h3>

                    <p className="text-sm text-slate-600 leading-relaxed mb-4">
                      {ev.summary}
                    </p>

                    {ev.highlights && ev.highlights.length > 0 && (
                      <ul className="mt-auto pt-4 border-t border-slate-200/75 space-y-1.5">
                        {ev.highlights.slice(0, 2).map((item, i) => (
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
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
};

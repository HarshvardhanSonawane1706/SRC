import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Calendar, ClipboardList, MapPin } from 'lucide-react';
import { HeroSection } from '../components/HeroSection';
import { TiltCard } from '../components/TiltCard';
import { PageRoute } from '../lib/router';
import { RegistrationForm, SrcEvent, TeamMember } from '../types';

interface HomePageProps {
  isDark: boolean;
  events: SrcEvent[];
  formsByEvent: Record<string, RegistrationForm[]>;
  team: TeamMember[];
  upcomingCount: number;
  pastCount: number;
  formsCount: number;
  navigate: (route: PageRoute) => void;
}

function formatDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const PreviewImage: React.FC<{ src?: string; title: string; category: string }> = ({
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

export const HomePage: React.FC<HomePageProps> = ({
  isDark,
  events,
  formsByEvent,
  team,
  upcomingCount,
  pastCount,
  formsCount,
  navigate,
}) => {
  const featuredUpcoming = events
    .filter((e) => e.status === 'upcoming')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);

  const featuredCouncil = [...team]
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
    .slice(0, 4);

  return (
    <div>
      <HeroSection
        isDark={isDark}
        upcomingCount={upcomingCount}
        pastCount={pastCount}
        formsCount={formsCount}
        teamCount={team.length}
        onExploreUpcoming={() => navigate({ name: 'about' })}
        onQuickRegister={() => navigate({ name: 'upcoming' })}
      />

      {/* Featured Upcoming Events Preview */}
      <section className="py-16 sm:py-20 lg:py-24 bg-white dark:bg-[#0D1424] border-y border-slate-200/80 dark:border-slate-800 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 sm:mb-12">
            <div>
              <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] dark:text-[#E2B354] mb-2.5">
                Upcoming Campus Calendar
              </p>
              <h2 className="font-serif text-3xl lg:text-4xl font-medium text-[#171C26] dark:text-slate-50 text-balance">
                Open Event Registrations
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'upcoming' })}
              className="group inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-[#1B3A6B] dark:text-[#60A5FA] hover:text-[#132B52] dark:hover:text-sky-300 whitespace-nowrap cursor-pointer self-start md:self-end"
            >
              <span>View All Upcoming Events</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {featuredUpcoming.map((ev, index) => {
              const openForms = (formsByEvent[ev.id] || []).filter((f) => f.isOpen);
              return (
                <motion.div
                  key={ev.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{
                    duration: 0.45,
                    delay: index * 0.07,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  <TiltCard
                    onClick={() => navigate({ name: 'event', eventId: ev.id })}
                    className="group h-full bg-[#FAFAF8] dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-colors duration-200 hover:bg-white dark:hover:bg-[#162033] hover:border-[#1B3A6B]/35 dark:hover:border-sky-400/40 hover:shadow-xl"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-900">
                      <PreviewImage
                        src={ev.coverImage}
                        title={ev.title}
                        category={ev.category}
                      />
                    </div>
                    <div className="p-5 sm:p-6 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                        <span className="font-medium text-[#9A6B16] dark:text-[#E2B354]">
                          {ev.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDate(ev.date)}
                        </span>
                      </div>
                      <h3 className="font-serif text-xl font-medium text-[#171C26] dark:text-slate-50 leading-snug mb-2.5 group-hover:text-[#1B3A6B] dark:group-hover:text-[#60A5FA] transition-colors">
                        {ev.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5 line-clamp-2">
                        {ev.summary}
                      </p>
                      <div className="mt-auto pt-4 border-t border-slate-200/75 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                          <ClipboardList className="w-3.5 h-3.5 text-[#1B3A6B] dark:text-[#60A5FA]" />
                          {openForms.length}{' '}
                          {openForms.length === 1 ? 'Form Open' : 'Forms Open'}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1B3A6B] dark:text-[#60A5FA]">
                          Register
                          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  </TiltCard>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Institutional Charter & Dean Student Affairs Spotlight */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#FAFAF8] dark:bg-[#0A0F1A] border-b border-slate-200/80 dark:border-slate-800 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 space-y-5"
            >
              <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] dark:text-[#E2B354]">
                Office of the Dean Student Affairs · JIT Nagpur
              </p>
              <h2 className="font-serif text-3xl lg:text-4xl font-medium leading-[1.15] text-[#171C26] dark:text-slate-50 text-balance">
                Parliamentary Student Governance & Holistic Development
              </h2>
              <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-300 leading-[1.75] max-w-2xl">
                Working in partnership with Institute Management, Staff, and Parents,
                JIT SRC provides structured co-curricular, cultural, technical,
                sports, and social welfare opportunities—building leadership,
                character, volunteering, and fiscal responsibility across campus.
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5 pt-2">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate({ name: 'about' })}
                  className="btn-sheen group inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 text-sm font-semibold text-white bg-[#1B3A6B] dark:bg-[#2B5BB5] rounded-xl hover:bg-[#132B52] dark:hover:bg-[#3B6FD4] transition-colors cursor-pointer"
                >
                  <span>Read Full SRC Charter</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate({ name: 'past-events' })}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 text-sm font-medium text-[#171C26] dark:text-slate-100 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700/80 rounded-xl hover:border-[#1B3A6B]/40 dark:hover:border-sky-400/50 transition-colors cursor-pointer"
                >
                  <span>Explore Past Events Archive</span>
                </motion.button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5"
            >
              <TiltCard
                maxTilt={4}
                className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 lg:p-8 space-y-5"
              >
                <blockquote className="font-serif italic text-xl leading-[1.55] text-[#171C26] dark:text-slate-50">
                  “Always remember that education is not just about acquiring degrees,
                  but about becoming responsible citizens, compassionate individuals,
                  and competent professionals.”
                </blockquote>
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-[#171C26] dark:text-slate-200">
                    Office of the Dean Student Affairs
                  </span>
                  <span className="font-mono">JIT Nagpur</span>
                </div>
              </TiltCard>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Council Leadership Snapshot */}
      <section className="py-16 sm:py-20 lg:py-24 bg-white dark:bg-[#0D1424] transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] dark:text-[#E2B354] mb-2.5">
                Council Leadership
              </p>
              <h2 className="font-serif text-3xl lg:text-4xl font-medium text-[#171C26] dark:text-slate-50 text-balance">
                Faculty Mentors & Student Office Bearers
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'council' })}
              className="group inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-[#1B3A6B] dark:text-[#60A5FA] hover:text-[#132B52] dark:hover:text-sky-300 whitespace-nowrap cursor-pointer self-start md:self-end"
            >
              <span>View Complete Council ({team.length} Members)</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {featuredCouncil.map((member, idx) => (
              <motion.div
                key={member.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{
                  duration: 0.4,
                  delay: idx * 0.05,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <TiltCard
                  onClick={() => navigate({ name: 'council' })}
                  className="group h-full bg-[#FAFAF8] dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 cursor-pointer transition-colors duration-200 hover:bg-white dark:hover:bg-[#162033] hover:border-[#1B3A6B]/35 dark:hover:border-sky-400/40 hover:shadow-md"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#EEF2F8] dark:bg-[#16233B] border border-[#1B3A6B]/20 dark:border-sky-400/25 text-[#1B3A6B] dark:text-[#60A5FA] flex items-center justify-center font-serif text-lg font-semibold mb-4 transition-transform duration-200 group-hover:scale-105">
                    {member.initials}
                  </div>
                  <p className="text-xs font-semibold text-[#1B3A6B] dark:text-[#60A5FA] mb-1">
                    {member.post}
                  </p>
                  <h3 className="font-serif text-lg font-medium text-[#171C26] dark:text-slate-50 mb-1.5">
                    {member.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {member.department}
                  </p>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Subtle Campus Quick-Facts Band */}
      <section className="py-10 sm:py-12 bg-[#FAFAF8] dark:bg-[#0A0F1A] border-t border-slate-200/80 dark:border-slate-800 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#1B3A6B] dark:text-[#60A5FA]" />
              Jhulelal Institute of Technology, Lonara, Nagpur
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#1B3A6B] dark:text-[#60A5FA]" />
              Parliamentary Sessions & Co-Curricular Forum
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'upcoming' })}
            className="min-h-[40px] font-semibold text-[#1B3A6B] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            Browse Open Registrations →
          </button>
        </div>
      </section>
    </div>
  );
};

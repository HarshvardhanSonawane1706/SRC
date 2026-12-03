import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, Landmark } from 'lucide-react';
import { CAMPUS_IMAGES } from '../data/seedData';
import { AnimatedCounter } from './AnimatedCounter';
import { SRC_LOGO_PATH } from './LogoSplashIntro';

interface HeroSectionProps {
  isDark: boolean;
  upcomingCount: number;
  pastCount: number;
  formsCount: number;
  teamCount: number;
  onExploreUpcoming: () => void;
  onQuickRegister: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  isDark,
  upcomingCount,
  pastCount,
  formsCount,
  teamCount,
  onExploreUpcoming,
  onQuickRegister,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="top"
      className="relative pt-7 pb-12 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-24 overflow-hidden bg-[#FAFAF8] dark:bg-[#0A0F1A] transition-colors duration-300"
    >
      {/* Subtle architectural dot texture + ambient dual-theme glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.30] dark:opacity-[0.15]"
        style={{
          backgroundImage: isDark
            ? 'radial-gradient(#475569 0.9px, transparent 0.9px)'
            : 'radial-gradient(#CBD5E1 0.85px, transparent 0.85px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[-12%] w-[420px] sm:w-[520px] h-[420px] sm:h-[520px] rounded-full opacity-35 dark:opacity-22 blur-3xl"
        style={{
          background: isDark
            ? 'radial-gradient(circle, rgba(59,130,246,0.36) 0%, rgba(201,154,59,0.16) 48%, transparent 72%)'
            : 'radial-gradient(circle, rgba(27,58,107,0.14) 0%, rgba(154,107,22,0.10) 48%, transparent 72%)',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Two-column balanced split: Left Editorial + Official Crest, Right Sunlit Campus Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-9 lg:gap-12 items-stretch">
          {/* Left Editorial Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-between py-1"
          >
            <div>
              {/* Official SRC Emblem & Institutional Attribution */}
              <div className="flex items-center gap-3.5 mb-5 sm:mb-6">
                <img
                  src={SRC_LOGO_PATH}
                  alt="JIT SRC Official Crest"
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-contain shrink-0 drop-shadow-sm"
                />
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs font-semibold tracking-wider uppercase text-[#9A6B16] dark:text-[#E2B354] leading-snug">
                    Jhulelal Institute of Technology, Nagpur
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Office of the Dean Student Affairs · Official Forum
                  </p>
                </div>
              </div>

              <h1 className="font-serif text-[clamp(2rem,5vw,3.75rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[#171C26] dark:text-slate-50 text-balance mb-4 sm:mb-6">
                Students’ Representative Council
              </h1>

              <p className="text-[15px] sm:text-base lg:text-[17px] text-slate-600 dark:text-slate-300 leading-[1.7] max-w-xl mb-6 sm:mb-8">
                A parliamentary student governance body working in partnership with
                Institute Management, Faculty, and Parents to cultivate leadership,
                innovation, cultural vitality, and holistic personal growth across
                every school at JIT.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={onQuickRegister}
                className="btn-sheen group inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3.5 text-sm font-semibold text-white bg-[#1B3A6B] dark:bg-[#2B5BB5] rounded-xl hover:bg-[#132B52] dark:hover:bg-[#3B6FD4] transition-colors duration-200 cursor-pointer whitespace-nowrap shadow-sm"
              >
                <span>Register for Upcoming Events</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={onExploreUpcoming}
                className="group inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3.5 text-sm font-medium text-[#171C26] dark:text-slate-100 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700/80 rounded-xl hover:border-[#1B3A6B]/40 dark:hover:border-sky-400/50 hover:bg-slate-50/70 dark:hover:bg-[#162033] transition-colors duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>Explore Charter & Vision</span>
                <ArrowUpRight className="w-4 h-4 text-slate-500 dark:text-slate-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </motion.button>
            </div>
          </motion.div>

          {/* Right Sunlit Campus Editorial Photograph */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col"
          >
            <div className="group relative w-full h-[230px] sm:h-[320px] lg:h-full lg:min-h-[410px] rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-[#EFECE6] dark:bg-[#111827] shadow-sm">
              {!imgError ? (
                <img
                  src={CAMPUS_IMAGES.hero}
                  alt="Jhulelal Institute of Technology, Nagpur sunlit academic courtyard with students walking together"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-gradient-to-br from-[#F3F5F8] to-[#E6EBF2] dark:from-[#111827] dark:to-[#162033] text-[#1B3A6B] dark:text-[#60A5FA]">
                  <Landmark className="w-12 h-12 mb-3 opacity-80" />
                  <span className="font-serif text-xl font-medium text-center">
                    Jhulelal Institute of Technology, Nagpur
                  </span>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0F1A]/90 via-[#0A0F1A]/45 to-transparent p-4 sm:p-6 pt-14">
                <p className="text-[10px] sm:text-xs font-mono tracking-wider uppercase text-white/80">
                  Academic Session 2026–27 · Parliamentary Student Governance
                </p>
                <p className="text-xs sm:text-sm md:text-base text-white/95 mt-1 font-medium leading-snug">
                  Nurturing responsible citizens, compassionate individuals, and competent professionals.
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Animated Institutional Proof Strip (full-width below hero split) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="mt-8 sm:mt-11 lg:mt-14 grid grid-cols-2 lg:grid-cols-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#111827]/90 overflow-hidden divide-x divide-y lg:divide-y-0 divide-slate-200 dark:divide-slate-800"
        >
          <div className="p-4 sm:p-5 lg:px-7 lg:py-6">
            <div className="font-mono text-2xl sm:text-3xl font-medium text-[#171C26] dark:text-slate-50">
              <AnimatedCounter value={upcomingCount} />
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Upcoming Campus Events
            </div>
          </div>
          <div className="p-4 sm:p-5 lg:px-7 lg:py-6">
            <div className="font-mono text-2xl sm:text-3xl font-medium text-[#171C26] dark:text-slate-50">
              <AnimatedCounter value={formsCount} />
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Active Registration Forms
            </div>
          </div>
          <div className="p-4 sm:p-5 lg:px-7 lg:py-6">
            <div className="font-mono text-2xl sm:text-3xl font-medium text-[#171C26] dark:text-slate-50">
              <AnimatedCounter value={teamCount} />
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Council Members & Mentors
            </div>
          </div>
          <div className="p-4 sm:p-5 lg:px-7 lg:py-6">
            <div className="font-mono text-2xl sm:text-3xl font-medium text-[#171C26] dark:text-slate-50">
              <AnimatedCounter value={pastCount} />
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Archived Council Milestones
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

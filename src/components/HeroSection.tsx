import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, Landmark } from 'lucide-react';
import { CAMPUS_IMAGES } from '../data/seedData';

interface HeroSectionProps {
  upcomingCount: number;
  pastCount: number;
  formsCount: number;
  teamCount: number;
  onExploreUpcoming: () => void;
  onQuickRegister: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  upcomingCount,
  pastCount,
  formsCount,
  teamCount,
  onExploreUpcoming,
  onQuickRegister,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <section id="top" className="relative pt-10 pb-16 lg:pt-16 lg:pb-24 overflow-hidden">
      {/* Subtle architectural grid texture on light alabaster canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'radial-gradient(#CBD5E1 0.85px, transparent 0.85px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
        {/* Two-column balanced institutional split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Editorial Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-between py-2"
          >
            <div>
              <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] mb-5">
                Jhulelal Institute of Technology, Nagpur · Office of the Dean Student Affairs
              </p>

              <h1 className="font-serif text-[clamp(2.35rem,4.1vw,3.85rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[#171C26] text-balance mb-6">
                Students’ Representative Council
              </h1>

              <p className="text-base lg:text-[17px] text-slate-600 leading-[1.7] max-w-xl mb-8">
                A parliamentary student governance body working in partnership with
                Institute Management, Faculty, and Parents to cultivate leadership,
                innovation, cultural vitality, and holistic personal growth across
                every school at JIT.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onQuickRegister}
                className="group inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-[#1B3A6B] rounded-lg hover:bg-[#132B52] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer whitespace-nowrap shadow-sm"
              >
                <span>Register for Upcoming Events</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={onExploreUpcoming}
                className="group inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-[#171C26] bg-white border border-slate-200 rounded-lg hover:border-[#1B3A6B]/40 hover:bg-slate-50/70 transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>Explore Charter & Calendar</span>
                <ArrowUpRight className="w-4 h-4 text-slate-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>
          </motion.div>

          {/* Right Architectural Media Anchor */}
          <motion.div
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col"
          >
            <div className="group relative flex-1 min-h-[300px] lg:min-h-[430px] rounded-xl overflow-hidden border border-slate-200/90 bg-[#EFECE6]">
              {!imgError ? (
                <img
                  src={CAMPUS_IMAGES.hero}
                  alt="Jhulelal Institute of Technology, Nagpur sunlit academic courtyard with students walking together"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-gradient-to-br from-[#F3F5F8] to-[#E6EBF2] text-[#1B3A6B]">
                  <Landmark className="w-12 h-12 mb-3 opacity-80" />
                  <span className="font-serif text-xl font-medium">
                    Jhulelal Institute of Technology, Nagpur
                  </span>
                </div>
              )}

              {/* Subtle measured caption scrim at bottom */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F172A]/80 via-[#0F172A]/35 to-transparent p-6 pt-14">
                <p className="text-xs font-mono tracking-wider uppercase text-white/80">
                  Academic Session 2026–27 · Parliamentary Student Governance
                </p>
                <p className="text-sm text-white/95 mt-1 font-medium">
                  Nurturing responsible citizens, compassionate individuals, and competent professionals.
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Operational Institutional Proof Strip (full-width below 2-column split) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="mt-12 lg:mt-14 grid grid-cols-2 lg:grid-cols-4 border-y border-slate-200 bg-white/75 backdrop-blur-xs divide-y lg:divide-y-0 lg:divide-x divide-slate-200"
        >
          <div className="p-5 lg:px-7 lg:py-6">
            <div className="font-mono text-2xl lg:text-3xl font-medium text-[#171C26] tabular-nums">
              {String(upcomingCount).padStart(2, '0')}
            </div>
            <div className="text-xs text-slate-600 mt-1">
              Upcoming SRC Campus Events
            </div>
          </div>
          <div className="p-5 lg:px-7 lg:py-6">
            <div className="font-mono text-2xl lg:text-3xl font-medium text-[#171C26] tabular-nums">
              {String(formsCount).padStart(2, '0')}
            </div>
            <div className="text-xs text-slate-600 mt-1">
              Active Event Registration Forms
            </div>
          </div>
          <div className="p-5 lg:px-7 lg:py-6">
            <div className="font-mono text-2xl lg:text-3xl font-medium text-[#171C26] tabular-nums">
              {String(teamCount).padStart(2, '0')}
            </div>
            <div className="text-xs text-slate-600 mt-1">
              Council Members & Faculty Mentors
            </div>
          </div>
          <div className="p-5 lg:px-7 lg:py-6">
            <div className="font-mono text-2xl lg:text-3xl font-medium text-[#171C26] tabular-nums">
              {String(pastCount).padStart(2, '0')}
            </div>
            <div className="text-xs text-slate-600 mt-1">
              Archived Council Milestones
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

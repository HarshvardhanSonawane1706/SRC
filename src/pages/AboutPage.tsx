import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { AboutSection } from '../components/AboutSection';
import { TiltCard } from '../components/TiltCard';
import { PageRoute } from '../lib/router';

interface AboutPageProps {
  navigate: (route: PageRoute) => void;
}

const PARLIAMENTARY_STEPS = [
  {
    step: 'Step 01',
    title: 'Proposal & Motion Submission',
    detail:
      'Any student or class representative interested in campus improvement, co-curricular events, or student welfare introduces a formal idea to the SRC Secretariat.',
  },
  {
    step: 'Step 02',
    title: 'Parliamentary Deliberation',
    detail:
      'Council delegates review feasibility, alignment with institute values, program planning requirements, and fiscal allocations under parliamentary procedures.',
  },
  {
    step: 'Step 03',
    title: 'Council Vote & Presidential Confirmation',
    detail:
      'Proposals are voted upon democratically by council representatives and formally confirmed by the Student Body President alongside faculty coordinators.',
  },
  {
    step: 'Step 04',
    title: 'Execution & Partnership',
    detail:
      'Approved initiatives are delivered in partnership with the Office of the Dean Student Affairs, Institute Management, Staff, and Parents for campus-wide benefit.',
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({ navigate }) => {
  return (
    <div>
      {/* Page Header Banner */}
      <section className="pt-10 pb-10 sm:pt-12 bg-[#FAFAF8] dark:bg-[#0A0F1A] border-b border-slate-200/80 dark:border-slate-800 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] dark:text-[#E2B354] mb-3">
            About JIT SRC · Jhulelal Institute of Technology, Nagpur
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#171C26] dark:text-slate-50 text-balance max-w-3xl mb-4">
            Charter, Vision & Office of the Dean Student Affairs
          </h1>
          <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Discover how the Students’ Representative Council operates through
            parliamentary governance to foster innovation, character, leadership,
            and vibrant student life across JIT.
          </p>
        </div>
      </section>

      {/* Main Institutional Charter & Dean Student Affairs Details */}
      <AboutSection />

      {/* Parliamentary Procedure Breakdown */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#FAFAF8] dark:bg-[#0A0F1A] transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] dark:text-[#E2B354] mb-3">
              02 · How the Council Works
            </p>
            <h2 className="font-serif text-3xl lg:text-4xl font-medium text-[#171C26] dark:text-slate-50 text-balance">
              Parliamentary Procedure & Student Participation
            </h2>
            <p className="text-sm lg:text-base text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
              Every initiative at JIT SRC follows transparent parliamentary
              discipline—empowering students in leadership, organizational
              behavior, volunteering, event planning, and fiscal management.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {PARLIAMENTARY_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{
                  duration: 0.45,
                  delay: idx * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <TiltCard className="h-full bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 transition-colors duration-200 hover:border-[#1B3A6B]/35 dark:hover:border-sky-400/40 hover:shadow-md">
                  <div className="font-mono text-xs font-medium text-[#9A6B16] dark:text-[#E2B354] mb-3">
                    {item.step}
                  </div>
                  <h3 className="font-serif text-lg font-medium text-[#171C26] dark:text-slate-50 mb-2.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.detail}
                  </p>
                </TiltCard>
              </motion.div>
            ))}
          </div>

          <div className="mt-12 sm:mt-14 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <h3 className="font-serif text-2xl font-medium text-[#171C26] dark:text-slate-50 mb-2">
                Ready to Get Involved with JIT SRC?
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Explore upcoming campus events, register as a participant or
                volunteer crew member, or connect with the elected council team.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate({ name: 'upcoming' })}
                className="btn-sheen group inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 text-sm font-semibold text-white bg-[#1B3A6B] dark:bg-[#2B5BB5] rounded-xl hover:bg-[#132B52] dark:hover:bg-[#3B6FD4] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Upcoming Events</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </motion.button>
              <button
                type="button"
                onClick={() => navigate({ name: 'council' })}
                className="min-h-[46px] px-5 py-3 text-sm font-medium text-[#171C26] dark:text-slate-100 bg-[#FAFAF8] dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 rounded-xl hover:border-[#1B3A6B]/40 dark:hover:border-sky-400/50 transition-colors cursor-pointer whitespace-nowrap"
              >
                Meet the Council
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

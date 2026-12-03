import React from 'react';
import { motion } from 'motion/react';
import { TiltCard } from './TiltCard';

const PILLARS = [
  {
    index: '01',
    title: 'Parliamentary Governance',
    subtitle: 'Democratic Student Voice',
    body: 'The function of the Students’ Representative Council is grounded in parliamentary procedures. Student ideas and campus initiatives are formally presented, debated, voted upon, and confirmed by the Student Body President.',
  },
  {
    index: '02',
    title: 'Office of the Dean Student Affairs',
    subtitle: 'Nodal Center for Welfare & Fellowship',
    body: 'Acting as the institutional nodal center for student welfare, the Office ensures a conducive and constructive learning environment—promoting cooperation, fellowship, and all-round personality and leadership development.',
  },
  {
    index: '03',
    title: 'Holistic Co-Curricular Ecosystem',
    subtitle: 'Beyond Classroom Degrees',
    body: 'Students actively engage in management games and sports, cultural and literary showcases, and professional societies across every School under dedicated faculty coordinators to nurture creativity and innovation.',
  },
  {
    index: '04',
    title: 'Leadership & Fiscal Stewardship',
    subtitle: 'Character & Responsible Citizenship',
    body: 'JIT SRC develops real-world leadership skills, organizational behavior, program planning, community volunteering, and transparent fiscal management—building disciplined, resilient, and compassionate leaders.',
  },
];

export const AboutSection: React.FC = () => {
  return (
    <section
      id="about"
      className="py-16 sm:py-20 lg:py-28 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0D1424] transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Chapter Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-3xl mb-12 sm:mb-14"
        >
          <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] dark:text-[#E2B354] mb-3">
            01 · Institutional Charter & Mandate
          </p>
          <h2 className="font-serif text-3xl lg:text-[2.6rem] font-medium leading-[1.15] tracking-[-0.015em] text-[#171C26] dark:text-slate-50 text-balance">
            Shaping Character, Leadership & Campus Fellowship at JIT Nagpur
          </h2>
        </motion.div>

        {/* Two-column editorial narrative + Dean Student Affairs message */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 mb-14 sm:mb-16">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-5 text-[15px] sm:text-[15.5px] leading-[1.78] text-slate-700 dark:text-slate-300"
          >
            <p className="first-letter:text-5xl first-letter:font-serif first-letter:font-medium first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-[#1B3A6B] dark:first-letter:text-[#60A5FA] first-letter:leading-none">
              Students’ Representative Council is a representative structure through
              which students in the Institute become actively involved in the
              affairs of the Institute—working in partnership with Institute
              Management, Staff, and Parents for the benefit of the Institute and
              its student community.
            </p>
            <p>
              The Jhulelal Institute of Technology, Nagpur hosts one of the most
              active, vibrant, and multifaceted councils:{' '}
              <strong className="font-semibold text-[#171C26] dark:text-slate-100">
                Jhulelal Institute of Technology Students’ Representative Council (JIT SRC)
              </strong>
              . Its purpose is to provide programs, activities, and services that
              serve the curricular, co-curricular, cultural, social, recreational,
              and educational interests of students across every academic school.
            </p>
            <p>
              Any student interested in leadership, organizational behavior, event
              planning, volunteering, or deeper campus involvement is warmly
              welcomed into JIT SRC. Through structured parliamentary deliberation
              and hands-on execution, members build enduring skills in program
              planning, fiscal management, and collaborative governance.
            </p>
          </motion.div>

          {/* Editorial Pull-Quote / Office of Dean Student Affairs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <TiltCard
              maxTilt={4}
              className="h-full flex flex-col justify-between bg-[#FAFAF8] dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-7 lg:p-8"
            >
              <div>
                <p className="text-xs font-medium tracking-widest uppercase text-slate-500 dark:text-slate-400 mb-4">
                  Office of the Dean Student Affairs
                </p>
                <blockquote className="font-serif italic text-xl lg:text-[22px] leading-[1.5] text-[#171C26] dark:text-slate-50 mb-5">
                  “Education is not just about acquiring degrees, but about becoming
                  responsible citizens, compassionate individuals, and competent
                  professionals.”
                </blockquote>
                <p className="text-sm leading-[1.7] text-slate-600 dark:text-slate-300">
                  College life is a unique journey that shapes not only your career,
                  but also your character, values, and outlook towards life. At JIT,
                  we nurture talent, encourage innovation, and provide ample scope,
                  opportunities, and facilities for all-round personality and
                  leadership growth.
                </p>
              </div>

              <div className="mt-7 pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-[#171C26] dark:text-slate-200">
                  Stay curious, disciplined, and resilient
                </span>
                <span className="font-mono">JIT Nagpur</span>
              </div>
            </TiltCard>
          </motion.div>
        </div>

        {/* Four Institutional Pillars with 3D Tilt Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {PILLARS.map((pillar, idx) => (
            <motion.div
              key={pillar.index}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{
                duration: 0.45,
                delay: idx * 0.06,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <TiltCard className="group h-full bg-[#FAFAF8] dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 transition-colors duration-200 hover:bg-white dark:hover:bg-[#162033] hover:border-[#1B3A6B]/35 dark:hover:border-sky-400/40 hover:shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-xs font-medium text-[#9A6B16] dark:text-[#E2B354]">
                    {pillar.index}
                  </span>
                  <span className="h-[1px] flex-1 ml-3 bg-slate-200 dark:bg-slate-700/80 group-hover:bg-[#1B3A6B]/30 dark:group-hover:bg-sky-400/40 transition-colors" />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  {pillar.subtitle}
                </p>
                <h3 className="font-serif text-lg font-medium text-[#171C26] dark:text-slate-50 mb-3 group-hover:text-[#1B3A6B] dark:group-hover:text-[#60A5FA] transition-colors">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {pillar.body}
                </p>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

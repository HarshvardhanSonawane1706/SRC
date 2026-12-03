import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { AccentTone, COUNCIL_WINGS, CouncilWing, TeamMember } from '../types';
import { TiltCard } from './TiltCard';

interface CouncilSectionProps {
  members: TeamMember[];
}

const TONE_STYLES: Record<
  AccentTone,
  { bg: string; border: string; text: string; pattern: string }
> = {
  navy: {
    bg: 'bg-[#EEF2F8] dark:bg-[#16233B]',
    border: 'border-[#1B3A6B]/20 dark:border-sky-400/25',
    text: 'text-[#1B3A6B] dark:text-[#60A5FA]',
    pattern: 'rgba(59, 130, 246, 0.14)',
  },
  gold: {
    bg: 'bg-[#FAF5EB] dark:bg-[#261F12]',
    border: 'border-[#9A6B16]/25 dark:border-amber-400/25',
    text: 'text-[#855A10] dark:text-[#E2B354]',
    pattern: 'rgba(226, 179, 84, 0.14)',
  },
  forest: {
    bg: 'bg-[#EEF5F1] dark:bg-[#11261E]',
    border: 'border-[#1E563A]/20 dark:border-emerald-400/25',
    text: 'text-[#1E563A] dark:text-emerald-400',
    pattern: 'rgba(52, 211, 153, 0.14)',
  },
  slate: {
    bg: 'bg-[#F1F3F6] dark:bg-[#1A2233]',
    border: 'border-slate-300 dark:border-slate-700',
    text: 'text-slate-700 dark:text-slate-300',
    pattern: 'rgba(148, 163, 184, 0.14)',
  },
};

export const CouncilSection: React.FC<CouncilSectionProps> = ({ members }) => {
  const [selectedWing, setSelectedWing] = useState<'All' | CouncilWing>('All');

  const filteredMembers = useMemo(() => {
    return members
      .filter((m) => selectedWing === 'All' || m.wing === selectedWing)
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  }, [members, selectedWing]);

  return (
    <section
      id="council"
      className="py-14 sm:py-20 lg:py-24 bg-[#FAFAF8] dark:bg-[#0A0F1A] border-b border-slate-200/80 dark:border-slate-800 transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] dark:text-[#E2B354] mb-3">
              Office Bearers & Faculty Mentorship
            </p>
            <h2 className="font-serif text-3xl lg:text-[2.5rem] font-medium leading-[1.15] text-[#171C26] dark:text-slate-50 text-balance">
              JIT SRC Council Directory & Posts
            </h2>
            <p className="text-sm lg:text-base text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
              Meet the Dean Student Affairs, Faculty Coordinators, Executive
              Council, Secretariat, and Committee Heads serving the student body at
              Jhulelal Institute of Technology, Nagpur.
            </p>
          </div>

          {/* Mobile-friendly horizontally scrollable Wing Segmented Tabs */}
          <div className="w-full lg:w-auto overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <div
              role="tablist"
              aria-label="Filter council members by wing"
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-[#111827] border border-transparent dark:border-slate-800 rounded-xl"
            >
              {(['All', ...COUNCIL_WINGS] as const).map((wing) => {
                const active = selectedWing === wing;
                return (
                  <button
                    key={wing}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedWing(wing)}
                    className={`relative min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'text-[#171C26] dark:text-slate-50'
                        : 'text-slate-600 dark:text-slate-400 hover:text-[#171C26] dark:hover:text-slate-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="council-wing-indicator"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-white dark:bg-[#1E293B] rounded-lg shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{wing}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Council Roster Grid with 3D Tilt Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
          {filteredMembers.map((member, index) => {
            const tone = TONE_STYLES[member.accentTone] || TONE_STYLES.navy;

            return (
              <motion.div
                key={member.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{
                  duration: 0.4,
                  delay: Math.min(index * 0.04, 0.24),
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <TiltCard className="group h-full bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 flex flex-col transition-colors duration-200 hover:border-[#1B3A6B]/35 dark:hover:border-sky-400/40 hover:shadow-lg">
                  <div className="flex items-start justify-between gap-4 mb-5">
                    <div
                      className={`w-14 h-14 rounded-xl border ${tone.bg} ${tone.border} ${tone.text} flex items-center justify-center font-serif text-xl font-semibold tracking-tight transition-transform duration-200 group-hover:scale-105`}
                      style={{
                        backgroundImage: `radial-gradient(${tone.pattern} 1px, transparent 1px)`,
                        backgroundSize: '8px 8px',
                      }}
                    >
                      {member.initials}
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {String(member.order || index + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-[#1B3A6B] dark:text-[#60A5FA] tracking-wide mb-1">
                    {member.post}
                  </p>

                  <h3 className="font-serif text-xl font-medium text-[#171C26] dark:text-slate-50 leading-snug mb-2">
                    {member.name}
                  </h3>

                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-3.5 leading-relaxed">
                    <span>{member.department}</span>
                    {member.year && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{member.year}</span>
                      </>
                    )}
                  </div>

                  {member.bio && (
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 mt-auto pt-3.5 border-t border-slate-100 dark:border-slate-800">
                      {member.bio}
                    </p>
                  )}

                  <div className="mt-3 pt-2 text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                    {member.wing}
                  </div>
                </TiltCard>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

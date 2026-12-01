import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { AccentTone, COUNCIL_WINGS, CouncilWing, TeamMember } from '../types';

interface CouncilSectionProps {
  members: TeamMember[];
}

const TONE_STYLES: Record<
  AccentTone,
  { bg: string; border: string; text: string; pattern: string }
> = {
  navy: {
    bg: 'bg-[#EEF2F8]',
    border: 'border-[#1B3A6B]/20',
    text: 'text-[#1B3A6B]',
    pattern: 'rgba(27, 58, 107, 0.08)',
  },
  gold: {
    bg: 'bg-[#FAF5EB]',
    border: 'border-[#9A6B16]/25',
    text: 'text-[#855A10]',
    pattern: 'rgba(154, 107, 22, 0.09)',
  },
  forest: {
    bg: 'bg-[#EEF5F1]',
    border: 'border-[#1E563A]/20',
    text: 'text-[#1E563A]',
    pattern: 'rgba(30, 86, 58, 0.08)',
  },
  slate: {
    bg: 'bg-[#F1F3F6]',
    border: 'border-slate-300',
    text: 'text-slate-700',
    pattern: 'rgba(71, 85, 105, 0.08)',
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
    <section id="council" className="py-20 lg:py-28 bg-[#FAFAF8] border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] mb-3">
              04 · Office Bearers & Faculty Mentorship
            </p>
            <h2 className="font-serif text-3xl lg:text-[2.5rem] font-medium leading-[1.15] text-[#171C26] text-balance">
              JIT SRC Council Directory & Posts
            </h2>
            <p className="text-sm lg:text-base text-slate-600 mt-3 leading-relaxed">
              Meet the Dean Student Affairs, Faculty Coordinators, Executive
              Council, Secretariat, and Committee Heads serving the student body at
              Jhulelal Institute of Technology, Nagpur.
            </p>
          </div>

          {/* Wing Segmented Tabs */}
          <div
            role="tablist"
            aria-label="Filter council members by wing"
            className="flex items-center flex-wrap gap-1 p-1 bg-slate-200/65 rounded-lg self-start lg:self-end"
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
                  className={`relative px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-[#171C26]' : 'text-slate-600 hover:text-[#171C26]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="council-wing-indicator"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-white rounded-md shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{wing}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Council Roster Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredMembers.map((member, index) => {
            const tone = TONE_STYLES[member.accentTone] || TONE_STYLES.navy;

            return (
              <motion.article
                key={member.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{
                  duration: 0.4,
                  delay: Math.min(index * 0.04, 0.25),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group bg-white border border-slate-200/90 rounded-xl p-6 flex flex-col transition-all duration-200 hover:-translate-y-1 hover:border-[#1B3A6B]/35 hover:shadow-md"
              >
                {/* Monogram Crest + Order Index */}
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div
                    className={`w-14 h-14 rounded-lg border ${tone.bg} ${tone.border} ${tone.text} flex items-center justify-center font-serif text-xl font-semibold tracking-tight transition-transform duration-200 group-hover:scale-105`}
                    style={{
                      backgroundImage: `radial-gradient(${tone.pattern} 1px, transparent 1px)`,
                      backgroundSize: '8px 8px',
                    }}
                  >
                    {member.initials}
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {String(member.order || index + 1).padStart(2, '0')}
                  </span>
                </div>

                {/* Post (Primary Role Title) */}
                <p className="text-xs font-semibold text-[#1B3A6B] tracking-wide mb-1">
                  {member.post}
                </p>

                {/* Member Name */}
                <h3 className="font-serif text-xl font-medium text-[#171C26] leading-snug mb-2">
                  {member.name}
                </h3>

                {/* Quiet unboxed metadata with typographic separators */}
                <div className="text-xs text-slate-500 mb-3.5 leading-relaxed">
                  <span>{member.department}</span>
                  {member.year && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span>{member.year}</span>
                    </>
                  )}
                </div>

                {member.bio && (
                  <p className="text-xs leading-relaxed text-slate-600 mt-auto pt-3.5 border-t border-slate-100">
                    {member.bio}
                  </p>
                )}

                <div className="mt-3 pt-2 text-[11px] text-slate-400 font-medium">
                  {member.wing}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

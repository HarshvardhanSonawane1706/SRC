import React from 'react';
import { CouncilSection } from '../components/CouncilSection';
import { TeamMember } from '../types';

interface CouncilPageProps {
  members: TeamMember[];
}

export const CouncilPage: React.FC<CouncilPageProps> = ({ members }) => {
  return (
    <div>
      {/* Page Header */}
      <section className="pt-10 pb-8 sm:pt-12 sm:pb-10 bg-white dark:bg-[#0D1424] border-b border-slate-200/80 dark:border-slate-800 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] dark:text-[#E2B354] mb-3">
            Council Directory · Academic Session 2026–27
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#171C26] dark:text-slate-50 text-balance max-w-3xl mb-4">
            Students’ Representative Council Team & Posts
          </h1>
          <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            The faculty leadership, elected executive office bearers, secretariat
            coordinators, and committee secretaries representing students at
            Jhulelal Institute of Technology, Nagpur.
          </p>
        </div>
      </section>

      <CouncilSection members={members} />
    </div>
  );
};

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
      <section className="pt-12 pb-10 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B16] mb-3">
            Council Directory · Academic Session 2026–27
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-medium text-[#171C26] text-balance max-w-3xl mb-4">
            Students’ Representative Council Team & Posts
          </h1>
          <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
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

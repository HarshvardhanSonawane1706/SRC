import React from 'react';
import { PageRoute, routeToHash } from '../lib/router';

interface FooterProps {
  navigate: (route: PageRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ navigate }) => {
  const linkProps = (route: PageRoute) => ({
    href: routeToHash(route),
    onClick: (e: React.MouseEvent) => {
      e.preventDefault();
      navigate(route);
    },
  });

  return (
    <footer className="bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-200/80">
          <div className="md:col-span-5 space-y-3">
            <h3 className="font-serif text-xl font-semibold text-[#171C26]">
              JIT Students’ Representative Council
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed max-w-md">
              Office of the Dean Student Affairs, Jhulelal Institute of Technology,
              Lonara, Off Koradi Road, Nagpur, Maharashtra.
            </p>
            <p className="text-xs text-slate-500">
              Encouraging character, leadership, innovation, volunteering, and
              parliamentary student governance across every academic school.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pages
            </p>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <a {...linkProps({ name: 'home' })} className="hover:text-[#1B3A6B] transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a {...linkProps({ name: 'about' })} className="hover:text-[#1B3A6B] transition-colors">
                  About SRC & Charter
                </a>
              </li>
              <li>
                <a {...linkProps({ name: 'upcoming' })} className="hover:text-[#1B3A6B] transition-colors">
                  Upcoming Events
                </a>
              </li>
              <li>
                <a {...linkProps({ name: 'past-events' })} className="hover:text-[#1B3A6B] transition-colors">
                  Past Events Archive
                </a>
              </li>
              <li>
                <a {...linkProps({ name: 'council' })} className="hover:text-[#1B3A6B] transition-colors">
                  Council Directory
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Council Administration
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Authorized faculty coordinators and SRC office bearers can publish
              events, configure custom registration forms, and sync responses to
              Google Sheets.
            </p>
            <div className="pt-1">
              <a
                {...linkProps({ name: 'admin' })}
                className="text-sm font-medium text-[#1B3A6B] hover:underline cursor-pointer"
              >
                Open SRC Admin Portal →
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} Jhulelal Institute of Technology Students’
            Representative Council (JIT SRC), Nagpur.
          </p>
          <p>Office of the Dean Student Affairs</p>
        </div>
      </div>
    </footer>
  );
};

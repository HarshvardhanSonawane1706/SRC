import React from 'react';
import { motion } from 'motion/react';
import {
  Archive,
  BookOpen,
  CalendarDays,
  Home,
  Users,
} from 'lucide-react';
import { PageRoute, routeToHash } from '../lib/router';

interface MobileBottomNavProps {
  currentRoute: PageRoute;
  navigate: (route: PageRoute) => void;
}

const MOBILE_TABS: {
  id: 'home' | 'about' | 'upcoming' | 'past-events' | 'council';
  label: string;
  route: PageRoute;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', route: { name: 'home' }, Icon: Home },
  { id: 'about', label: 'About', route: { name: 'about' }, Icon: BookOpen },
  { id: 'upcoming', label: 'Events', route: { name: 'upcoming' }, Icon: CalendarDays },
  { id: 'past-events', label: 'Archive', route: { name: 'past-events' }, Icon: Archive },
  { id: 'council', label: 'Council', route: { name: 'council' }, Icon: Users },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentRoute,
  navigate,
}) => {
  const isActive = (id: string) => {
    if (currentRoute.name === id) return true;
    if (currentRoute.name === 'event' && id === 'upcoming') return true;
    return false;
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0D1424]/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 pb-safe"
    >
      <div className="grid grid-cols-5 h-[56px] max-w-lg mx-auto px-1">
        {MOBILE_TABS.map(({ id, label, route, Icon }) => {
          const active = isActive(id);
          return (
            <a
              key={id}
              href={routeToHash(route)}
              onClick={(e) => {
                e.preventDefault();
                navigate(route);
              }}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[44px] min-w-[44px] transition-colors active:scale-95 ${
                active
                  ? 'text-[#1B3A6B] dark:text-[#60A5FA]'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-tab-top-bar"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute top-0 inset-x-3 h-[2.5px] rounded-b-full bg-[#1B3A6B] dark:bg-[#60A5FA]"
                />
              )}
              <Icon className="w-[21px] h-[21px]" />
              <span className="text-[10px] font-medium tracking-tight mt-1 leading-none">
                {label}
              </span>
            </a>
          );
        })}
      </div>
    </nav>
  );
};

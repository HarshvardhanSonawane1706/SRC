import React, { useState } from 'react';
import { motion, useScroll, useSpring, AnimatePresence } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { PageRoute, routeToHash } from '../lib/router';

interface NavbarProps {
  currentRoute: PageRoute;
  navigate: (route: PageRoute) => void;
}

const NAV_ITEMS: { label: string; route: PageRoute }[] = [
  { label: 'Home', route: { name: 'home' } },
  { label: 'About SRC', route: { name: 'about' } },
  { label: 'Upcoming', route: { name: 'upcoming' } },
  { label: 'Past Events', route: { name: 'past-events' } },
  { label: 'Council', route: { name: 'council' } },
];

export const Navbar: React.FC<NavbarProps> = ({ currentRoute, navigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const isRouteActive = (target: PageRoute) => {
    if (currentRoute.name === target.name) return true;
    if (currentRoute.name === 'event' && target.name === 'upcoming') return true;
    return false;
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAFAF8]/92 backdrop-blur-md border-b border-slate-200/85">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href={routeToHash({ name: 'home' })}
          onClick={(e) => {
            e.preventDefault();
            navigate({ name: 'home' });
          }}
          className="font-serif text-xl font-semibold tracking-tight text-[#171C26] whitespace-nowrap shrink-0 hover:text-[#1B3A6B] transition-colors"
        >
          JIT SRC
        </a>

        {/* Zone 2: 5 concise single-line page navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.route);
            return (
              <a
                key={item.route.name}
                href={routeToHash(item.route)}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.route);
                }}
                aria-current={active ? 'page' : undefined}
                className={`nav-link-underline transition-colors whitespace-nowrap shrink-0 py-1 ${
                  active
                    ? 'text-[#1B3A6B] font-semibold'
                    : 'hover:text-[#171C26]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href={routeToHash({ name: 'admin' })}
            onClick={(e) => {
              e.preventDefault();
              navigate({ name: 'admin' });
            }}
            className={`hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium rounded-lg active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3A6B] ${
              currentRoute.name === 'admin'
                ? 'bg-[#132B52] text-white'
                : 'bg-[#1B3A6B] text-white hover:bg-[#132B52]'
            }`}
          >
            Admin Portal
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 text-slate-700 hover:bg-white transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Scroll depth hairline */}
      <motion.div
        style={{ scaleX }}
        className="h-[2px] bg-[#1B3A6B] origin-left"
      />

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden bg-white border-b border-slate-200 px-6 py-5 space-y-2"
          >
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(item.route);
              return (
                <a
                  key={item.route.name}
                  href={routeToHash(item.route)}
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    navigate(item.route);
                  }}
                  className={`block py-2 text-base font-medium ${
                    active ? 'text-[#1B3A6B] font-semibold' : 'text-slate-700 hover:text-[#1B3A6B]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate({ name: 'admin' });
                }}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1B3A6B] rounded-lg hover:bg-[#132B52] transition-colors cursor-pointer"
              >
                Admin Portal
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

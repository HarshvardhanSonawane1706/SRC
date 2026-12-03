import React, { useEffect, useState } from 'react';
import { motion, useScroll, useSpring, AnimatePresence } from 'motion/react';
import { ChevronRight, Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { PageRoute, routeToHash } from '../lib/router';
import { SRC_LOGO_PATH } from './LogoSplashIntro';

interface NavbarProps {
  currentRoute: PageRoute;
  navigate: (route: PageRoute) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const NAV_ITEMS: { label: string; shortLabel: string; route: PageRoute }[] = [
  { label: 'Home', shortLabel: 'Home', route: { name: 'home' } },
  { label: 'About SRC', shortLabel: 'About', route: { name: 'about' } },
  { label: 'Upcoming', shortLabel: 'Upcoming', route: { name: 'upcoming' } },
  { label: 'Past Events', shortLabel: 'Past', route: { name: 'past-events' } },
  { label: 'Council', shortLabel: 'Council', route: { name: 'council' } },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  navigate,
  isDark,
  onToggleTheme,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [currentRoute]);

  const isRouteActive = (target: PageRoute) => {
    if (currentRoute.name === target.name) return true;
    if (currentRoute.name === 'event' && target.name === 'upcoming') return true;
    return false;
  };

  const handleNavClick = (e: React.MouseEvent, target: PageRoute) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigate(target);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FAFAF8]/95 dark:bg-[#0A0F1A]/95 backdrop-blur-md border-b border-slate-200/85 dark:border-slate-800/90 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[56px] md:h-[72px] flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Official SRC Crest + Single-line Brand Wordmark */}
          <a
            href={routeToHash({ name: 'home' })}
            onClick={(e) => handleNavClick(e, { name: 'home' })}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3A6B] rounded-lg"
          >
            <img
              src={SRC_LOGO_PATH}
              alt="JIT SRC Official Logo"
              referrerPolicy="no-referrer"
              className="w-9 h-9 md:w-11 md:h-11 rounded-full object-contain shrink-0 drop-shadow-xs transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-serif text-lg md:text-xl font-semibold tracking-tight text-[#171C26] dark:text-slate-100 group-hover:text-[#1B3A6B] dark:group-hover:text-[#60A5FA] transition-colors">
              JIT SRC
            </span>
          </a>

          {/* Zone 2: 5 concise single-line page navigation links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(item.route);
              return (
                <a
                  key={item.route.name}
                  href={routeToHash(item.route)}
                  onClick={(e) => handleNavClick(e, item.route)}
                  aria-current={active ? 'page' : undefined}
                  className={`nav-link-underline transition-colors whitespace-nowrap shrink-0 py-1 ${
                    active
                      ? 'text-[#1B3A6B] dark:text-[#60A5FA] font-semibold'
                      : 'hover:text-[#171C26] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + Primary Action (Desktop) / Menu Toggle (Mobile) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-10 h-10 md:w-11 md:h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-amber-300 flex items-center justify-center hover:border-[#1B3A6B]/40 dark:hover:border-sky-400/50 hover:bg-slate-50 dark:hover:bg-[#162033] active:scale-95 transition-all duration-150 cursor-pointer shrink-0"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={isDark ? 'sun' : 'moon'}
                  initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center justify-center"
                >
                  {isDark ? (
                    <Sun className="w-[18px] h-[18px]" />
                  ) : (
                    <Moon className="w-[18px] h-[18px]" />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>

            <a
              href={routeToHash({ name: 'admin' })}
              onClick={(e) => handleNavClick(e, { name: 'admin' })}
              className={`btn-sheen hidden sm:inline-flex items-center justify-center min-h-[40px] md:min-h-[42px] px-4 md:px-5 py-2 text-xs md:text-sm font-medium rounded-xl active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3A6B] ${
                currentRoute.name === 'admin'
                  ? 'bg-[#132B52] dark:bg-[#2563EB] text-white'
                  : 'bg-[#1B3A6B] dark:bg-[#2B5BB5] text-white hover:bg-[#132B52] dark:hover:bg-[#3B6FD4]'
              }`}
            >
              Admin Portal
            </a>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-[#171C26] dark:text-slate-100 flex items-center justify-center active:scale-95 transition-all duration-150 cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Scroll depth hairline */}
        <motion.div
          style={{ scaleX }}
          className="h-[2px] bg-[#1B3A6B] dark:bg-[#60A5FA] origin-left"
        />

        {/* Expandable Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              aria-label="Mobile menu navigation"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0D1424] shadow-xl"
            >
              <div className="px-4 py-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const active = isRouteActive(item.route);
                  return (
                    <a
                      key={item.route.name}
                      href={routeToHash(item.route)}
                      onClick={(e) => handleNavClick(e, item.route)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center justify-between min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#EEF2F8] dark:bg-[#16233B] text-[#1B3A6B] dark:text-[#60A5FA] font-semibold'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#111827]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronRight className="w-4 h-4 opacity-50" />
                    </a>
                  );
                })}

                <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800">
                  <a
                    href={routeToHash({ name: 'admin' })}
                    onClick={(e) => handleNavClick(e, { name: 'admin' })}
                    className={`flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      currentRoute.name === 'admin'
                        ? 'bg-[#132B52] dark:bg-[#2563EB] text-white'
                        : 'bg-[#1B3A6B] dark:bg-[#2B5BB5] text-white hover:bg-[#132B52]'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>SRC Admin Portal</span>
                  </a>
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Immediately Visible Mobile Top Navigation Bar (scrolls naturally, zero sticky bloat) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden bg-white dark:bg-[#0D1424] border-b border-slate-200/80 dark:border-slate-800 transition-colors duration-300"
      >
        <div className="flex items-center gap-1.5 px-3 py-2 overflow-x-auto no-scrollbar">
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.route);
            return (
              <a
                key={item.route.name}
                href={routeToHash(item.route)}
                onClick={(e) => handleNavClick(e, item.route)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 flex items-center transition-colors ${
                  active
                    ? 'bg-[#1B3A6B] dark:bg-[#2B5BB5] text-white font-semibold'
                    : 'bg-slate-100/90 dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#162033]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <a
            href={routeToHash({ name: 'admin' })}
            onClick={(e) => handleNavClick(e, { name: 'admin' })}
            aria-current={currentRoute.name === 'admin' ? 'page' : undefined}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 flex items-center transition-colors ${
              currentRoute.name === 'admin'
                ? 'bg-[#1B3A6B] dark:bg-[#2B5BB5] text-white font-semibold'
                : 'bg-slate-100/90 dark:bg-[#111827] text-[#1B3A6B] dark:text-[#60A5FA] hover:bg-slate-200/70 dark:hover:bg-[#162033]'
            }`}
          >
            Admin Portal
          </a>
        </div>
      </nav>
    </>
  );
};

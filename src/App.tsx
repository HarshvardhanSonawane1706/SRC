import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import { auth, initSheetsAuth } from './lib/firebase';
import {
  fetchAllEvents,
  fetchAllTeamMembers,
  fetchFormsForEvent,
} from './lib/firestoreService';
import { DEFAULT_EVENTS, DEFAULT_FORMS, DEFAULT_TEAM } from './data/seedData';
import { RegistrationForm, SrcEvent, TeamMember } from './types';
import { useRouter } from './lib/router';
import { useTheme } from './lib/theme';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { LogoSplashIntro } from './components/LogoSplashIntro';
import { AdminPortalModal } from './components/AdminPortalModal';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { UpcomingEventsPage } from './pages/UpcomingEventsPage';
import { PastEventsPage } from './pages/PastEventsPage';
import { CouncilPage } from './pages/CouncilPage';
import { EventDetailPage } from './pages/EventDetailPage';

function groupDefaultForms(): Record<string, RegistrationForm[]> {
  const map: Record<string, RegistrationForm[]> = {};
  for (const form of DEFAULT_FORMS) {
    if (!map[form.eventId]) map[form.eventId] = [];
    map[form.eventId].push(form);
  }
  return map;
}

export default function App() {
  const { route, navigate } = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const [showSplash, setShowSplash] = useState<boolean>(true);

  const [events, setEvents] = useState<SrcEvent[]>(DEFAULT_EVENTS);
  const [formsByEvent, setFormsByEvent] =
    useState<Record<string, RegistrationForm[]>>(groupDefaultForms);
  const [team, setTeam] = useState<TeamMember[]>(DEFAULT_TEAM);
  const [isLiveDb, setIsLiveDb] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [adminUser, setAdminUser] = useState<User | null>(null);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  useEffect(() => {
    if (showSplash) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showSplash]);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const [dbEvents, dbTeam] = await Promise.all([
        fetchAllEvents(),
        fetchAllTeamMembers(),
      ]);

      if (dbEvents.length > 0 || dbTeam.length > 0) {
        const formsMap: Record<string, RegistrationForm[]> = {};
        await Promise.all(
          dbEvents.map(async (ev) => {
            formsMap[ev.id] = await fetchFormsForEvent(ev.id);
          })
        );
        setEvents(dbEvents);
        setFormsByEvent(formsMap);
        setTeam(dbTeam.length > 0 ? dbTeam : DEFAULT_TEAM);
        setIsLiveDb(true);
      } else {
        setEvents(DEFAULT_EVENTS);
        setFormsByEvent(groupDefaultForms());
        setTeam(DEFAULT_TEAM);
        setIsLiveDb(false);
      }
    } catch (err) {
      console.error('Falling back to default institutional content:', err);
      setEvents(DEFAULT_EVENTS);
      setFormsByEvent(groupDefaultForms());
      setTeam(DEFAULT_TEAM);
      setIsLiveDb(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    const unsubAdmin = onAuthStateChanged(auth, (user) => {
      setAdminUser(user);
    });
    const unsubSheets = initSheetsAuth();
    return () => {
      unsubAdmin();
      unsubSheets();
    };
  }, []);

  const upcomingEvents = useMemo(
    () => events.filter((e) => e.status === 'upcoming'),
    [events]
  );

  const pastEvents = useMemo(
    () => events.filter((e) => e.status === 'past'),
    [events]
  );

  const totalOpenForms = useMemo(() => {
    let count = 0;
    for (const ev of upcomingEvents) {
      const list = formsByEvent[ev.id] || [];
      count += list.filter((f) => f.isOpen).length;
    }
    return count;
  }, [upcomingEvents, formsByEvent]);

  const activeEvent =
    route.name === 'event'
      ? events.find((e) => e.id === route.eventId) || null
      : null;

  const pageKey =
    route.name === 'event' ? `event-${route.eventId}` : route.name;

  return (
    <ErrorBoundary>
      <AnimatePresence>
        {showSplash && <LogoSplashIntro onComplete={handleSplashComplete} />}
      </AnimatePresence>

      <div className="min-h-screen flex flex-col overflow-x-clip bg-[#FAFAF8] dark:bg-[#0A0F1A] text-[#171C26] dark:text-slate-100 transition-colors duration-300">
        <Navbar
          currentRoute={route}
          navigate={navigate}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />

        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={pageKey}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {route.name === 'home' && (
                <HomePage
                  isDark={isDark}
                  events={events}
                  formsByEvent={formsByEvent}
                  team={team}
                  upcomingCount={upcomingEvents.length}
                  pastCount={pastEvents.length}
                  formsCount={totalOpenForms}
                  navigate={navigate}
                />
              )}

              {route.name === 'about' && <AboutPage navigate={navigate} />}

              {route.name === 'upcoming' && (
                <UpcomingEventsPage
                  events={events}
                  formsByEvent={formsByEvent}
                  loading={loading}
                  navigate={navigate}
                />
              )}

              {route.name === 'past-events' && (
                <PastEventsPage events={events} navigate={navigate} />
              )}

              {route.name === 'council' && <CouncilPage members={team} />}

              {route.name === 'event' && (
                <EventDetailPage
                  event={activeEvent}
                  forms={activeEvent ? formsByEvent[activeEvent.id] || [] : []}
                  initialFormId={route.formId}
                  isLiveDb={isLiveDb}
                  navigate={navigate}
                />
              )}

              {route.name === 'admin' && (
                <AdminPortalModal
                  open={true}
                  embedded={true}
                  adminUser={adminUser}
                  isLiveDb={isLiveDb}
                  events={events}
                  formsByEvent={formsByEvent}
                  team={team}
                  onClose={() => navigate({ name: 'home' })}
                  onRefreshData={refreshData}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer navigate={navigate} />
        <MobileBottomNav currentRoute={route} navigate={navigate} />
      </div>
    </ErrorBoundary>
  );
}

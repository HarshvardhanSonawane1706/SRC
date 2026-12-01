import { useCallback, useEffect, useState } from 'react';

export type PageRoute =
  | { name: 'home' }
  | { name: 'about' }
  | { name: 'upcoming' }
  | { name: 'past-events' }
  | { name: 'council' }
  | { name: 'admin' }
  | { name: 'event'; eventId: string; formId?: string };

export function parseHashRoute(hash: string): PageRoute {
  const cleaned = (hash || '#/').replace(/^#/, '') || '/';
  const [rawPath, rawQuery] = cleaned.split('?');
  const path = rawPath.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(rawQuery || '');

  if (path === '/' || path === '/home') return { name: 'home' };
  if (path === '/about') return { name: 'about' };
  if (path === '/upcoming') return { name: 'upcoming' };
  if (path === '/past-events') return { name: 'past-events' };
  if (path === '/council') return { name: 'council' };
  if (path === '/admin') return { name: 'admin' };

  const eventMatch = path.match(/^\/event\/([^/]+)$/);
  if (eventMatch && eventMatch[1]) {
    const formId = params.get('form') || undefined;
    return {
      name: 'event',
      eventId: decodeURIComponent(eventMatch[1]),
      formId,
    };
  }

  return { name: 'home' };
}

export function routeToHash(route: PageRoute): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'about':
      return '#/about';
    case 'upcoming':
      return '#/upcoming';
    case 'past-events':
      return '#/past-events';
    case 'council':
      return '#/council';
    case 'admin':
      return '#/admin';
    case 'event': {
      const base = `#/event/${encodeURIComponent(route.eventId)}`;
      return route.formId
        ? `${base}?form=${encodeURIComponent(route.formId)}`
        : base;
    }
  }
}

export function useRouter() {
  const [route, setRoute] = useState<PageRoute>(() =>
    parseHashRoute(window.location.hash)
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: PageRoute) => {
    const targetHash = routeToHash(next);
    if (window.location.hash === targetHash) {
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.location.hash = targetHash;
    }
  }, []);

  return { route, navigate };
}

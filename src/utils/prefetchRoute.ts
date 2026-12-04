/**
 * Centralized lazy route importers + deduplicated hover/touch/idle prefetcher.
 * Prefetching a route's chunk on hover or touchstart eliminates wait time on navigation.
 */
export const routeLoaders = {
  tournaments: () => import('../pages/TournamentsPage'),
  events: () => import('../pages/EventsDirectoryPage'),
  eventDetail: () => import('../pages/EventDetailPage'),
  zeno: () => import('../pages/ZenoPage'),
  about: () => import('../pages/AboutPage'),
  leaderboard: () => import('../pages/LeaderboardPage'),
  rules: () => import('../pages/RulesPage'),
  bracket: () => import('../pages/BracketPage'),
  spin: () => import('../pages/SpinPage'),
  contest: () => import('../pages/ContestPage'),
  winners: () => import('../pages/WinnersPage'),
} as const;

type RouteKey = keyof typeof routeLoaders;

const prefetched = new Set<RouteKey>();

function resolveRouteKey(path: string): RouteKey | null {
  const clean = path.split('#')[0].split('?')[0];
  if (clean === '/tournaments') return 'tournaments';
  if (clean === '/events') return 'events';
  if (clean.startsWith('/events/')) return 'eventDetail';
  if (clean === '/zeno') return 'zeno';
  if (clean === '/about') return 'about';
  if (clean === '/leaderboard') return 'leaderboard';
  if (clean === '/rules') return 'rules';
  if (clean === '/bracket') return 'bracket';
  if (clean === '/spin') return 'spin';
  if (clean === '/contest') return 'contest';
  if (clean === '/winners') return 'winners';
  return null;
}

export function prefetchRoute(path: string): void {
  const key = resolveRouteKey(path);
  if (!key || prefetched.has(key)) return;
  prefetched.add(key);
  void routeLoaders[key]().catch(() => {
    prefetched.delete(key);
  });
}

export function warmPrimaryRoutesOnIdle(): () => void {
  if (typeof window === 'undefined') return () => {};
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return () => {};

  const warm = () => {
    prefetchRoute('/tournaments');
    prefetchRoute('/events');
    prefetchRoute('/zeno');
  };

  const ric = (window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  }).requestIdleCallback;

  if (ric) {
    const id = ric(warm, { timeout: 2200 });
    return () => {
      (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(id);
    };
  }

  const timer = window.setTimeout(warm, 1400);
  return () => window.clearTimeout(timer);
}

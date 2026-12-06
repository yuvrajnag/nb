import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { NavigationProgressBar, RouteLoader } from './components/ui/RouteLoader';
import { ArenaProvider } from './context/ArenaContext';
import { AuthProvider, useAuth, type AuthUser } from './context/AuthContext';
import { HomePage } from './pages/HomePage';
import { IntroGatePage } from './pages/IntroGatePage';
import type { ArenaService } from './services/arenaService';
import { routeLoaders, warmPrimaryRoutesOnIdle } from './utils/prefetchRoute';

const TournamentsPage = lazy(() =>
  routeLoaders.tournaments().then((m) => ({ default: m.TournamentsPage })),
);
const EventsDirectoryPage = lazy(() =>
  routeLoaders.events().then((m) => ({ default: m.EventsDirectoryPage })),
);
const EventDetailPage = lazy(() =>
  routeLoaders.eventDetail().then((m) => ({ default: m.EventDetailPage })),
);
const ZenoPage = lazy(() =>
  routeLoaders.zeno().then((m) => ({ default: m.ZenoPage })),
);
const AboutPage = lazy(() =>
  routeLoaders.about().then((m) => ({ default: m.AboutPage })),
);
const LeaderboardPage = lazy(() =>
  routeLoaders.leaderboard().then((m) => ({ default: m.LeaderboardPage })),
);
const RulesPage = lazy(() =>
  routeLoaders.rules().then((m) => ({ default: m.RulesPage })),
);
const BracketPage = lazy(() =>
  routeLoaders.bracket().then((m) => ({ default: m.BracketPage })),
);
const SpinPage = lazy(() =>
  routeLoaders.spin().then((m) => ({ default: m.SpinPage })),
);
const ContestPage = lazy(() =>
  routeLoaders.contest().then((m) => ({ default: m.ContestPage })),
);
const WinnersPage = lazy(() =>
  routeLoaders.winners().then((m) => ({ default: m.WinnersPage })),
);

export function ArenaRoutes() {
  const { user } = useAuth();
  useEffect(() => warmPrimaryRoutesOnIdle(), []);

  if (!user) {
    return <IntroGatePage />;
  }

  return (
    <AppShell>
      <NavigationProgressBar />
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/tournaments" element={<TournamentsPage />} />
          <Route path="/events" element={<EventsDirectoryPage />} />
          <Route path="/events/:eventId" element={<EventDetailPage />} />
          <Route path="/zeno" element={<ZenoPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/rules" element={<RulesPage />} />
          <Route path="/bracket" element={<BracketPage />} />
          <Route path="/spin" element={<SpinPage />} />
          <Route path="/contest" element={<ContestPage />} />
          <Route path="/winners" element={<WinnersPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}

export function App({
  service,
  initialUser,
}: {
  service?: ArenaService;
  initialUser?: AuthUser | null;
}) {
  return (
    <AuthProvider initialUser={initialUser}>
      <ArenaProvider service={service}>
        <BrowserRouter>
          <ArenaRoutes />
        </BrowserRouter>
      </ArenaProvider>
    </AuthProvider>
  );
}

export default App;

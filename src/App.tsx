import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ArenaProvider } from './context/ArenaContext';
import { HomePage } from './pages/HomePage';
import type { ArenaService } from './services/arenaService';

const TournamentsPage = lazy(() =>
  import('./pages/TournamentsPage').then((m) => ({ default: m.TournamentsPage })),
);
const EventsDirectoryPage = lazy(() =>
  import('./pages/EventsDirectoryPage').then((m) => ({ default: m.EventsDirectoryPage })),
);
const EventDetailPage = lazy(() =>
  import('./pages/EventDetailPage').then((m) => ({ default: m.EventDetailPage })),
);
const ZenoPage = lazy(() =>
  import('./pages/ZenoPage').then((m) => ({ default: m.ZenoPage })),
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const LeaderboardPage = lazy(() =>
  import('./pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })),
);
const RulesPage = lazy(() =>
  import('./pages/RulesPage').then((m) => ({ default: m.RulesPage })),
);
const BracketPage = lazy(() =>
  import('./pages/BracketPage').then((m) => ({ default: m.BracketPage })),
);
const SpinPage = lazy(() =>
  import('./pages/SpinPage').then((m) => ({ default: m.SpinPage })),
);
const ContestPage = lazy(() =>
  import('./pages/ContestPage').then((m) => ({ default: m.ContestPage })),
);
const WinnersPage = lazy(() =>
  import('./pages/WinnersPage').then((m) => ({ default: m.WinnersPage })),
);

function RouteFallback() {
  return <div style={{ minHeight: '60vh' }} aria-busy="true" />;
}

export function ArenaRoutes() {
  return (
    <AppShell>
      <Suspense fallback={<RouteFallback />}>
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

export function App({ service }: { service?: ArenaService }) {
  return (
    <ArenaProvider service={service}>
      <BrowserRouter>
        <ArenaRoutes />
      </BrowserRouter>
    </ArenaProvider>
  );
}

export default App;

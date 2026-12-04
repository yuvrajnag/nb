import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ArenaProvider } from './context/ArenaContext';
import { AboutPage } from './pages/AboutPage';
import { BracketPage } from './pages/BracketPage';
import { ContestPage } from './pages/ContestPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { EventsDirectoryPage } from './pages/EventsDirectoryPage';
import { HomePage } from './pages/HomePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { RulesPage } from './pages/RulesPage';
import { SpinPage } from './pages/SpinPage';
import { TournamentsPage } from './pages/TournamentsPage';
import { WinnersPage } from './pages/WinnersPage';
import { ZenoPage } from './pages/ZenoPage';
import type { ArenaService } from './services/arenaService';

export function ArenaRoutes() {
  return (
    <AppShell>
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

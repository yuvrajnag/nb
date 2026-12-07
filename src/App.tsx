import { Suspense, lazy, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { RouteLoader } from './components/ui/RouteLoader';
import { ArenaProvider } from './context/ArenaContext';
import { AuthProvider, useAuth, type AuthUser } from './context/AuthContext';
import { VisualCmsProvider, useVisualCms } from './context/VisualCmsContext';
import { HomePage } from './pages/HomePage';
import { IntroGatePage } from './pages/IntroGatePage';
import { LegalPage } from './pages/LegalPage';
import { StatusPage } from './pages/StatusPage';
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
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })),
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })),
);
const TicketsPage = lazy(() =>
  import('./pages/TicketsPage').then((m) => ({ default: m.TicketsPage })),
);
const SharedResourcePage = lazy(() =>
  import('./pages/SharedResourcePage').then((m) => ({ default: m.SharedResourcePage })),
);

/** Protected Visual Edit Route: verifies Super Admin and enters Visual Edit Mode on the real page component */
function VisualEditRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { isEditMode, isPreviewMode, enterEditMode } = useVisualCms();

  useEffect(() => {
    if (user?.isAdmin && !isEditMode && !isPreviewMode) {
      enterEditMode();
    }
  }, [user?.isAdmin, isEditMode, isPreviewMode, enterEditMode]);

  if (!user || !user.isAdmin) {
    return (
      <StatusPage
        code="403"
        title="ACCESS DENIED"
        message="This visual website editor is restricted to authorized NOVA BLAZE Super Administrators."
      />
    );
  }

  return <>{children}</>;
}

export function ArenaRoutes() {
  const { user, isLoadingSession } = useAuth();
  useEffect(() => warmPrimaryRoutesOnIdle(), []);

  if (isLoadingSession) {
    return <RouteLoader />;
  }

  if (!user) {
    return (
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/" element={<IntroGatePage />} />
          <Route path="/privacy" element={<LegalPage kind="privacy" />} />
          <Route path="/terms" element={<LegalPage kind="terms" />} />
          <Route path="/bracket/:slug" element={<SharedResourcePage expectedType="bracket" />} />
          <Route path="/spin/:slug" element={<SharedResourcePage expectedType="spin" />} />
          <Route path="/:slug" element={<SharedResourcePage fallbackToIntro />} />
          <Route path="*" element={<IntroGatePage />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <AppShell>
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
          <Route path="/bracket/:slug" element={<SharedResourcePage expectedType="bracket" />} />
          <Route path="/spin" element={<SpinPage />} />
          <Route path="/spin/:slug" element={<SharedResourcePage expectedType="spin" />} />
          <Route path="/contest" element={<ContestPage />} />
          <Route path="/winners" element={<WinnersPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/tickets" element={<TicketsPage />} />

          {/* Simplified 2-Area Admin & Dedicated Protected Visual Edit Routes */}
          <Route path="/admin" element={<AdminPage defaultArea="edit" />} />
          <Route path="/admin/manage" element={<AdminPage defaultArea="manage" />} />
          <Route path="/admin/edit/home" element={<VisualEditRoute><HomePage /></VisualEditRoute>} />
          <Route path="/admin/edit/arena" element={<VisualEditRoute><TournamentsPage /></VisualEditRoute>} />
          <Route path="/admin/edit/events" element={<VisualEditRoute><EventsDirectoryPage /></VisualEditRoute>} />
          <Route path="/admin/edit/events/:eventId" element={<VisualEditRoute><EventDetailPage /></VisualEditRoute>} />
          <Route path="/admin/edit/zeno" element={<VisualEditRoute><ZenoPage /></VisualEditRoute>} />
          <Route path="/admin/edit/about" element={<VisualEditRoute><AboutPage /></VisualEditRoute>} />
          <Route path="/admin/edit/rules" element={<VisualEditRoute><RulesPage /></VisualEditRoute>} />
          <Route path="/admin/edit/winners" element={<VisualEditRoute><WinnersPage /></VisualEditRoute>} />
          <Route path="/admin/edit/contests" element={<VisualEditRoute><ContestPage /></VisualEditRoute>} />
          <Route path="/admin/edit/intro" element={<VisualEditRoute><IntroGatePage adminEditPreview /></VisualEditRoute>} />

          <Route path="/privacy" element={<LegalPage kind="privacy" />} />
          <Route path="/terms" element={<LegalPage kind="terms" />} />
          <Route path="/:slug" element={<SharedResourcePage />} />
          <Route
            path="*"
            element={
              <StatusPage
                code="404"
                title="PAGE NOT FOUND"
                message="The page you requested does not exist."
              />
            }
          />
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
      <VisualCmsProvider>
        <ArenaProvider service={service}>
          <BrowserRouter>
            <ArenaRoutes />
          </BrowserRouter>
        </ArenaProvider>
      </VisualCmsProvider>
    </AuthProvider>
  );
}

export default App;

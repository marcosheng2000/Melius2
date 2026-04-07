import { Toaster } from "@/components/ui/toaster"
import { useEffect } from 'react';
import { Sounds } from '@/lib/sounds';
import { QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from '@/lib/ThemeContext'
import { queryClientInstance } from '@/lib/query-client'
import { pagesConfig } from './pages.config'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import { TabStateProvider } from '@/lib/TabStateContext';

// ── Code-split all pages ────────────────────────────────────────────────
const Home       = lazy(() => import('./pages/Home'));
const Coach      = lazy(() => import('./pages/Coach'));
const Quests     = lazy(() => import('./pages/Quests'));
const Settings   = lazy(() => import('./pages/Settings'));
const Terms      = lazy(() => import('./pages/Terms'));
const Community  = lazy(() => import('./pages/Community'));
const Characters = lazy(() => import('./pages/Characters'));
const Stats      = lazy(() => import('./pages/Stats'));
const SkillTree  = lazy(() => import('./pages/SkillTree'));
const PageNotFound = lazy(() => import('./lib/PageNotFound'));

// ── Shared loading fallback ──────────────────────────────────────────────
function PageLoader() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-background">
      <div className="w-8 h-8 border-4 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
    </div>
  );
}

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return <PageLoader />;
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={
          <LayoutWrapper currentPageName={mainPageKey}>
            <MainPage />
          </LayoutWrapper>
        } />
        {Object.entries(Pages).map(([path, Page]) => (
          <Route
            key={path}
            path={`/${path}`}
            element={
              <LayoutWrapper currentPageName={path}>
                <Page />
              </LayoutWrapper>
            }
          />
        ))}
        <Route path="/Home"       element={<LayoutWrapper currentPageName="Home"><Home /></LayoutWrapper>} />
        <Route path="/Coach"      element={<LayoutWrapper currentPageName="Coach"><Coach /></LayoutWrapper>} />
        <Route path="/Settings"   element={<LayoutWrapper currentPageName="Settings"><Settings /></LayoutWrapper>} />
        <Route path="/Terms"      element={<LayoutWrapper currentPageName="Terms"><Terms /></LayoutWrapper>} />
        <Route path="/Community"  element={<LayoutWrapper currentPageName="Community"><Community /></LayoutWrapper>} />
        <Route path="/Characters" element={<LayoutWrapper currentPageName="Characters"><Characters /></LayoutWrapper>} />
        <Route path="/Stats"      element={<LayoutWrapper currentPageName="Stats"><Stats /></LayoutWrapper>} />
        <Route path="/SkillTree"  element={<LayoutWrapper currentPageName="SkillTree"><SkillTree /></LayoutWrapper>} />
        <Route path="/Quests"     element={<LayoutWrapper currentPageName="Quests"><Quests /></LayoutWrapper>} />
        <Route path="*"           element={<PageNotFound />} />
      </Routes>
    </Suspense>
  );
};

function AmbientStarter() {
  useEffect(() => {
    const start = () => {
      if (!Sounds.ambientRunning) Sounds.ambientStart();
      // Remove listeners after first interaction
      window.removeEventListener("click", start);
      window.removeEventListener("touchstart", start);
      window.removeEventListener("keydown", start);
    };
    window.addEventListener("click", start, { once: true });
    window.addEventListener("touchstart", start, { once: true });
    window.addEventListener("keydown", start, { once: true });
    return () => {
      window.removeEventListener("click", start);
      window.removeEventListener("touchstart", start);
      window.removeEventListener("keydown", start);
      Sounds.ambientStop();
    };
  }, []);
  return null;
}

function App() {
  return (
    <ThemeProvider>
      <AmbientStarter />
      <AuthProvider>
        <TabStateProvider>
          <QueryClientProvider client={queryClientInstance}>
            <Router>
              <AuthenticatedApp />
            </Router>
            <Toaster />
          </QueryClientProvider>
        </TabStateProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
import { type ReactNode, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import DashboardPage from '@/pages/dashboard';
import HabitsPage from '@/pages/habits';
import CalendarPage from '@/pages/calendar';
import { AuthPage } from '@/pages/auth';
import { LoadingScreen } from '@/components/layout';
import { useGetCurrentUser, getGetCurrentUserQueryKey } from '@workspace/api-client-react';
import {
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

function Protected({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  const user = useGetCurrentUser({
    query: {
      queryKey: getGetCurrentUserQueryKey(),
      retry: false,
    },
  });
  useEffect(() => {
    if (user.isError) setLocation('/login');
  }, [user.isError, setLocation]);
  if (user.isLoading) return <LoadingScreen />;
  if (user.isError || !user.data) return null;
  return <>{children}</>;
}

function DashboardRoute() { return <Protected><DashboardPage /></Protected>; }
function HabitsRoute() { return <Protected><HabitsPage /></Protected>; }
function CalendarRoute() { return <Protected><CalendarPage /></Protected>; }

function Router() {
  return (
    // Keep a shared shell (sidebar, navbar) outside the boundary so it
    // survives a page crash.
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={DashboardRoute} />
        <Route path="/habits" component={HabitsRoute} />
        <Route path="/calendar" component={CalendarRoute} />
        <Route path="/login"><AuthPage mode="login" /></Route>
        <Route path="/register"><AuthPage mode="register" /></Route>
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

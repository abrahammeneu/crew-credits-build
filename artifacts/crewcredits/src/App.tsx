import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import HomePage from "@/pages/home";
import ExplorePage from "@/pages/explore";
import TheaterPage from "@/pages/theater";
import ProfilePage from "@/pages/profile";
import DashboardPage from "@/pages/dashboard";
import AdminPage from "@/pages/admin";
import JobsPage from "@/pages/jobs";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function AppLayout() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <AuthProvider>
      <Switch>
        {/* Theater — fully immersive, no navbar */}
        <Route path="/projects/:id" component={TheaterPage} />

        {/* All other routes — with navbar */}
        <Route>
          <>
            <Navbar />
            <Switch>
              <Route path="/" component={HomePage} />
              <Route path="/explore" component={ExplorePage} />
              <Route path="/profile/:id" component={ProfilePage} />
              <Route path="/jobs" component={JobsPage} />
              <Route path="/login" component={LoginPage} />
              <Route path="/register" component={RegisterPage} />
              <Route path="/dashboard">
                <ProtectedRoute><DashboardPage /></ProtectedRoute>
              </Route>
              <Route path="/admin">
                <ProtectedRoute><AdminPage /></ProtectedRoute>
              </Route>
              <Route component={NotFound} />
            </Switch>
          </>
        </Route>
      </Switch>
      <Toaster />
    </AuthProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppLayout />
        </WouterRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

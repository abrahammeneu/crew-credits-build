import { Link, useLocation } from "wouter";
import { Film, Search, LayoutDashboard, Bell, LogOut, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLogout } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export function Navbar() {
  const [location, setLocation] = useLocation();
  const { user, clearAuth } = useAuth();
  const queryClient = useQueryClient();
  const logoutMutation = useLogout();

  function handleLogout() {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        clearAuth();
        queryClient.clear();
        setLocation("/login");
      },
    });
  }

  const navLink = (href: string, label: string) => (
    <Link
      href={href}
      className={`text-sm font-medium tracking-wide transition-colors hover:text-primary ${
        location === href ? "text-primary border-b border-primary pb-0.5" : "text-muted-foreground"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-8">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <Film className="w-5 h-5 text-primary" />
          <span className="font-bold tracking-wider text-foreground text-sm uppercase">CrewCredits</span>
        </Link>

        <div className="flex-1 hidden md:flex items-center gap-6">
          {navLink("/", "Home")}
          {navLink("/explore", "Explore")}
          {user && navLink("/dashboard", "Dashboard")}
          {user?.isAdmin && navLink("/admin", "Admin")}
        </div>

        <div className="ml-auto flex items-center gap-3">
          <button
            onClick={() => setLocation("/explore")}
            className="text-muted-foreground hover:text-foreground transition-colors"
            data-testid="button-search"
          >
            <Search className="w-4 h-4" />
          </button>

          {user ? (
            <div className="flex items-center gap-3">
              <button
                onClick={() => setLocation(`/profile/${user.id}`)}
                className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-xs font-bold text-primary hover:bg-primary/30 transition-colors"
                data-testid="button-profile"
              >
                {user.name.charAt(0).toUpperCase()}
              </button>
              <button
                onClick={handleLogout}
                className="text-muted-foreground hover:text-foreground transition-colors"
                data-testid="button-logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                data-testid="link-login"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="text-sm bg-primary text-primary-foreground px-3 py-1.5 rounded font-medium hover:opacity-90 transition-opacity"
                data-testid="link-register"
              >
                Join
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

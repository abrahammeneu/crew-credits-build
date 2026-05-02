import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Film, Home, Compass, Briefcase, LayoutDashboard, Bell, LogOut, Search, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLogout } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, authRequired: true },
];

export function Navbar() {
  const [location, setLocation] = useLocation();
  const { user, clearAuth } = useAuth();
  const queryClient = useQueryClient();
  const logoutMutation = useLogout();
  const [searchFocused, setSearchFocused] = useState(false);

  function handleLogout() {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        clearAuth();
        queryClient.clear();
        setLocation("/login");
      },
    });
  }

  const visibleNav = NAV_ITEMS.filter((n) => !n.authRequired || user);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-4">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-1.5 shrink-0 mr-2">
          <Film className="w-4 h-4 text-primary" />
          <span className="font-bold tracking-widest text-primary text-sm uppercase">CrewCredits</span>
        </Link>

        {/* Search bar */}
        <div className={`hidden md:flex items-center gap-2 flex-1 max-w-sm border rounded px-3 py-1.5 transition-colors ${
          searchFocused ? "border-primary/60 bg-card" : "border-border bg-card/50"
        }`}>
          <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <input
            type="text"
            placeholder="Search movies, artists, studios, skills..."
            className="flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none"
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            onKeyDown={(e) => { if (e.key === "Enter") setLocation("/explore"); }}
            data-testid="input-search"
          />
        </div>

        {/* Nav links */}
        <div className="hidden lg:flex items-center gap-1 ml-2">
          {visibleNav.map(({ href, label, icon: Icon }) => {
            const active = location === href;
            return (
              <Link key={href} href={href}>
                <button className={`flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold tracking-wider uppercase transition-colors relative ${
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}>
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                  {active && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-primary rounded-full" />}
                </button>
              </Link>
            );
          })}
          {user?.isAdmin && (
            <Link href="/admin">
              <button className={`flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold tracking-wider uppercase transition-colors relative ${
                location === "/admin" ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}>
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </button>
            </Link>
          )}
        </div>

        {/* Right side */}
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <button className="relative text-muted-foreground hover:text-foreground transition-colors p-1.5" data-testid="button-bell">
                <Bell className="w-4 h-4" />
                <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-primary rounded-full" />
              </button>
              <button
                onClick={() => setLocation(`/profile/${user.id}`)}
                className="w-8 h-8 rounded-full bg-primary/20 border-2 border-primary/40 flex items-center justify-center text-xs font-bold text-primary hover:bg-primary/30 transition-colors"
                data-testid="button-profile"
              >
                {user.name.charAt(0).toUpperCase()}
              </button>
              <button
                onClick={handleLogout}
                className="text-muted-foreground hover:text-foreground transition-colors p-1.5"
                data-testid="button-logout"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="link-login">
                Sign in
              </Link>
              <Link href="/register" className="text-sm bg-primary text-primary-foreground px-3 py-1.5 rounded font-medium hover:opacity-90 transition-opacity" data-testid="link-register">
                Join
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

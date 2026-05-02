import { Link, useLocation } from "wouter";
import { Star, Film, CheckCircle, Clock } from "lucide-react";
import {
  useGetFeed,
  useListFeaturedProjects,
  useGetRecommendedConnections,
  useGetStats,
} from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";

function VerifiedBadge() {
  return <CheckCircle className="w-3 h-3 text-primary inline-block ml-1" />;
}

export default function HomePage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { data: feed, isLoading: feedLoading } = useGetFeed();
  const { data: featured } = useListFeaturedProjects();
  const { data: recommended } = useGetRecommendedConnections();
  const { data: stats } = useGetStats();

  return (
    <div className="min-h-screen bg-background pt-14">
      <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-[260px_1fr_260px] gap-6">

        {/* Left — User panel / stats */}
        <aside className="hidden lg:block space-y-4">
          {user ? (
            <div className="border border-border rounded-lg bg-card overflow-hidden">
              <div className="h-20 bg-gradient-to-br from-primary/20 to-secondary/10" />
              <div className="px-4 pb-4 -mt-8">
                <div className="w-14 h-14 rounded-full bg-primary/20 border-2 border-card flex items-center justify-center text-lg font-bold text-primary mb-2">
                  {user.name.charAt(0)}
                </div>
                <p className="font-semibold text-foreground text-sm">{user.name}</p>
                {user.specialty && <p className="text-xs text-primary">{user.specialty}</p>}
                <div className="mt-3 pt-3 border-t border-border grid grid-cols-3 text-center gap-2">
                  <div><p className="text-sm font-bold text-foreground">{user.creditCount}</p><p className="text-[10px] text-muted-foreground">Credits</p></div>
                  <div><p className="text-sm font-bold text-foreground">{user.followerCount}</p><p className="text-[10px] text-muted-foreground">Followers</p></div>
                  <div><p className="text-sm font-bold text-foreground">{user.followingCount}</p><p className="text-[10px] text-muted-foreground">Following</p></div>
                </div>
                <button
                  onClick={() => setLocation(`/profile/${user.id}`)}
                  className="w-full mt-3 text-xs border border-primary text-primary rounded py-1.5 hover:bg-primary/10 transition-colors"
                >
                  View Full Portfolio
                </button>
              </div>
            </div>
          ) : (
            <div className="border border-border rounded-lg bg-card p-4">
              <Film className="w-6 h-6 text-primary mb-2" />
              <p className="text-sm font-semibold text-foreground mb-1">Join CrewCredits</p>
              <p className="text-xs text-muted-foreground mb-3">Claim your place in film history.</p>
              <Link href="/register" className="block text-center text-xs bg-primary text-primary-foreground rounded py-2 hover:opacity-90 transition-opacity">
                Request Invite
              </Link>
            </div>
          )}
          {stats && (
            <div className="border border-border rounded-lg bg-card p-4 space-y-2">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Platform</p>
              <div className="flex justify-between text-xs"><span className="text-muted-foreground">Artists</span><span className="text-foreground font-medium">{stats.totalArtists.toLocaleString()}</span></div>
              <div className="flex justify-between text-xs"><span className="text-muted-foreground">Projects</span><span className="text-foreground font-medium">{stats.totalProjects.toLocaleString()}</span></div>
              <div className="flex justify-between text-xs"><span className="text-muted-foreground">Verified Credits</span><span className="text-primary font-medium">{stats.verifiedCredits.toLocaleString()}</span></div>
            </div>
          )}
        </aside>

        {/* Center — Feed */}
        <main className="space-y-4">
          {user && (
            <div className="border border-border rounded-lg bg-card p-4">
              <p className="text-sm text-muted-foreground mb-3">Add your credits to build your portfolio...</p>
              <div className="flex gap-2">
                <button onClick={() => setLocation("/dashboard")} className="flex-1 text-xs bg-primary text-primary-foreground rounded py-2 hover:opacity-90 transition-opacity">
                  + Claim a Credit
                </button>
                <button onClick={() => setLocation("/explore")} className="flex-1 text-xs border border-border text-muted-foreground rounded py-2 hover:border-foreground hover:text-foreground transition-colors">
                  Browse Projects
                </button>
              </div>
            </div>
          )}

          {feedLoading ? (
            <div className="space-y-4">
              {[1,2,3].map(i => (
                <div key={i} className="border border-border rounded-lg bg-card p-4 animate-pulse">
                  <div className="flex gap-3 items-start">
                    <div className="w-9 h-9 rounded-full bg-muted shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-muted rounded w-1/3" />
                      <div className="h-3 bg-muted rounded w-1/2" />
                      <div className="h-16 bg-muted rounded" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : feed && feed.length > 0 ? (
            <div className="space-y-4">
              {feed.map((item) => (
                <div key={item.id} className="border border-border rounded-lg bg-card p-4 hover:border-border/80 transition-colors">
                  <div className="flex items-start gap-3">
                    <Link href={`/profile/${item.userId}`}>
                      <div className="w-9 h-9 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-sm font-bold text-primary shrink-0 hover:bg-primary/30 transition-colors cursor-pointer">
                        {item.user.name.charAt(0)}
                      </div>
                    </Link>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 flex-wrap">
                        <Link href={`/profile/${item.userId}`}>
                          <span className="text-sm font-semibold text-foreground hover:text-primary transition-colors cursor-pointer">
                            {item.user.name}
                          </span>
                        </Link>
                        {item.user.isVerified && <VerifiedBadge />}
                        <span className="text-xs text-muted-foreground">verified a credit</span>
                        <Clock className="w-3 h-3 text-muted-foreground ml-auto" />
                        <span className="text-xs text-muted-foreground">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="mt-2 border border-border/50 rounded p-3 bg-background/50">
                        <p className="text-sm font-medium text-foreground">{item.role}</p>
                        <p className="text-xs text-muted-foreground">{item.department}</p>
                        {item.specificContribution && (
                          <p className="text-xs text-foreground/80 mt-1 italic">"{item.specificContribution}"</p>
                        )}
                        <Link href={`/projects/${item.projectId}`}>
                          <span className="inline-flex items-center gap-1 mt-2 text-xs text-primary hover:underline cursor-pointer">
                            <Film className="w-3 h-3" /> {item.project.title}
                          </span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="border border-border rounded-lg bg-card p-8 text-center">
              <Film className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground">No credits verified yet</p>
              <p className="text-xs text-muted-foreground mt-1">Your story starts here. Claim your first credit.</p>
              {user && (
                <button onClick={() => setLocation("/dashboard")} className="mt-4 text-xs bg-primary text-primary-foreground px-4 py-2 rounded hover:opacity-90 transition-opacity">
                  Claim a Credit
                </button>
              )}
            </div>
          )}
        </main>

        {/* Right — Featured + Recommended */}
        <aside className="hidden lg:block space-y-4">
          <div className="border border-border rounded-lg bg-card p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Featured Projects</p>
              <Link href="/explore" className="text-[10px] text-primary hover:underline">View all</Link>
            </div>
            <div className="space-y-3">
              {featured && featured.length > 0 ? featured.slice(0, 3).map((p) => (
                <Link href={`/projects/${p.id}`} key={p.id}>
                  <div className="flex gap-2 items-start hover:opacity-80 transition-opacity cursor-pointer">
                    <div className="w-12 h-12 rounded bg-muted shrink-0 flex items-center justify-center">
                      <Film className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{p.title}</p>
                      {p.studio && <p className="text-[10px] text-muted-foreground">by {p.studio}</p>}
                      <div className="flex items-center gap-1 mt-0.5">
                        <Star className="w-3 h-3 text-primary fill-primary" />
                        <span className="text-[10px] text-muted-foreground">{p.rating.toFixed(1)}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              )) : (
                <p className="text-xs text-muted-foreground">No projects yet.</p>
              )}
            </div>
            <Link href="/explore" className="block text-[10px] text-primary hover:underline mt-3">
              Explore more projects →
            </Link>
          </div>

          {recommended && recommended.length > 0 && (
            <div className="border border-border rounded-lg bg-card p-4">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-3">Recommended Connections</p>
              <div className="space-y-3">
                {recommended.slice(0, 3).map((u) => (
                  <div key={u.id} className="flex items-center gap-2">
                    <Link href={`/profile/${u.id}`}>
                      <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-xs font-bold text-primary shrink-0 cursor-pointer hover:bg-primary/30 transition-colors">
                        {u.name.charAt(0)}
                      </div>
                    </Link>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{u.name}</p>
                      {u.specialty && <p className="text-[10px] text-muted-foreground truncate">{u.specialty}</p>}
                    </div>
                    <Link href={`/profile/${u.id}`}>
                      <button className="text-[10px] border border-primary/50 text-primary px-2 py-1 rounded hover:bg-primary/10 transition-colors shrink-0">
                        View
                      </button>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

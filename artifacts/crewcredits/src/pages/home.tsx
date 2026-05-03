import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Star, Film, CheckCircle, Clock, MapPin, Edit3,
  Image, Video, Link2, BarChart2, Tag, TrendingUp,
  Users, Briefcase, Globe, Plus, ChevronDown
} from "lucide-react";
import {
  useGetFeed,
  useListFeaturedProjects,
  useGetRecommendedConnections,
  useGetStats,
} from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";

type FeedTab = "FEED" | "PROJECTS" | "MEDIA" | "CONNECTIONS" | "OPPORTUNITIES";

const FEED_TABS: { id: FeedTab; icon: React.FC<{ className?: string }> }[] = [
  { id: "FEED", icon: Film },
  { id: "PROJECTS", icon: Briefcase },
  { id: "MEDIA", icon: Image },
  { id: "CONNECTIONS", icon: Users },
  { id: "OPPORTUNITIES", icon: Globe },
];

// Tiny sparkline SVG path (mock, ascending)
function Sparkline({ color = "#f59e0b", up = true }: { color?: string; up?: boolean }) {
  const path = up
    ? "M0,20 C5,18 10,14 15,12 C20,10 25,8 30,5 C35,3 40,2 45,1"
    : "M0,2 C5,4 10,8 15,10 C20,12 25,13 30,15 C35,16 40,18 45,20";
  return (
    <svg width="46" height="22" viewBox="0 0 46 22" fill="none">
      <path d={path} stroke={color} strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.8" />
    </svg>
  );
}

function Avatar({ name, size = "md", className = "" }: { name: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const sizes = { sm: "w-7 h-7 text-[10px]", md: "w-9 h-9 text-xs", lg: "w-14 h-14 text-lg" };
  return (
    <div className={`rounded-full bg-primary/20 border-2 border-primary/30 flex items-center justify-center font-bold text-primary shrink-0 ${sizes[size]} ${className}`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<FeedTab>("FEED");
  const { data: feed, isLoading: feedLoading } = useGetFeed();
  const { data: featured } = useListFeaturedProjects();
  const { data: recommended } = useGetRecommendedConnections();
  const { data: stats } = useGetStats();

  const userSkills: string[] = (user as any)?.skills ?? [];
  const userAvailability: string | null = (user as any)?.availability ?? null;

  return (
    <div className="min-h-screen bg-background pt-14">
      <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[260px_1fr_280px] gap-5">

        {/* ── Left sidebar ── */}
        <aside className="hidden lg:flex flex-col gap-4">

          {user ? (
            <div className="border border-border rounded-lg bg-card overflow-hidden">
              {/* Cover */}
              <div className="h-16 bg-gradient-to-br from-zinc-800 via-zinc-900 to-black relative">
                <div className="absolute inset-0 opacity-20"
                  style={{ backgroundImage: "repeating-linear-gradient(45deg,#fff 0,#fff 1px,transparent 0,transparent 50%)", backgroundSize: "6px 6px" }} />
              </div>
              {/* Avatar overlapping cover */}
              <div className="px-4 pb-4 -mt-8">
                <div className="relative inline-block mb-2">
                  <Avatar name={user.name} size="lg" className="border-4 border-card" />
                  {userAvailability === "available" && (
                    <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-card" />
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <p className="font-bold text-foreground text-sm leading-tight">{user.name}</p>
                  {user.isVerified && <CheckCircle className="w-3.5 h-3.5 text-primary shrink-0" />}
                </div>
                {user.specialty && (
                  <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-0.5">{user.specialty}</p>
                )}
                {user.location && (
                  <p className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                    <MapPin className="w-3 h-3" /> {user.location}
                  </p>
                )}
                {userAvailability === "available" && (
                  <p className="flex items-center gap-1 text-xs text-green-500 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
                    Available for work
                  </p>
                )}
                <button
                  onClick={() => setLocation(`/profile/${user.id}`)}
                  className="w-full mt-3 text-xs border border-primary/60 text-primary rounded py-1.5 hover:bg-primary/10 transition-colors flex items-center justify-center gap-1"
                >
                  View Public Profile
                  <Globe className="w-3 h-3 opacity-60" />
                </button>

                {/* Stats */}
                <div className="mt-3 pt-3 border-t border-border grid grid-cols-3 text-center gap-1">
                  <div>
                    <p className="text-sm font-bold text-foreground">{user.creditCount}</p>
                    <p className="text-[10px] text-muted-foreground">Credits</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">—</p>
                    <p className="text-[10px] text-muted-foreground">Followers</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">—</p>
                    <p className="text-[10px] text-muted-foreground">Following</p>
                  </div>
                </div>
              </div>

              {/* Skills */}
              <div className="px-4 pb-4 border-t border-border pt-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Skills</p>
                  <button className="text-[10px] text-primary hover:underline flex items-center gap-0.5">
                    <Edit3 className="w-2.5 h-2.5" /> Edit
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {userSkills.length > 0 ? (
                    userSkills.map((s) => (
                      <span key={s} className="text-[10px] px-2 py-0.5 rounded bg-muted border border-border text-muted-foreground">
                        {s}
                      </span>
                    ))
                  ) : (
                    ["VFX", "Compositing", "Nuke"].map((s) => (
                      <span key={s} className="text-[10px] px-2 py-0.5 rounded bg-muted border border-border text-muted-foreground">{s}</span>
                    ))
                  )}
                  <button className="text-[10px] px-2 py-0.5 rounded border border-dashed border-primary/40 text-primary hover:bg-primary/10 transition-colors flex items-center gap-0.5">
                    <Plus className="w-2.5 h-2.5" /> Add Skill
                  </button>
                </div>
              </div>

              {/* Portfolio highlight */}
              <div className="px-4 pb-4 border-t border-border pt-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">Portfolio Highlight</p>
                <div className="grid grid-cols-3 gap-1 mb-2">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="aspect-square rounded bg-zinc-800 border border-border flex items-center justify-center">
                      <Film className="w-4 h-4 text-muted-foreground/40" />
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setLocation(`/profile/${user.id}`)}
                  className="w-full text-xs bg-primary/10 border border-primary/30 text-primary rounded py-1.5 hover:bg-primary/20 transition-colors"
                >
                  View Full Portfolio
                </button>
              </div>
            </div>
          ) : (
            <div className="border border-border rounded-lg bg-card p-5">
              <Film className="w-6 h-6 text-primary mb-2" />
              <p className="text-sm font-semibold text-foreground mb-1">Join CrewCredits</p>
              <p className="text-xs text-muted-foreground mb-3">Claim your place in film history.</p>
              <Link href="/register" className="block text-center text-xs bg-primary text-primary-foreground rounded py-2 hover:opacity-90">
                Request Invite
              </Link>
            </div>
          )}

          {/* Platform stats */}
          {stats && (
            <div className="border border-border rounded-lg bg-card p-4 space-y-2">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Platform</p>
              <div className="flex justify-between text-xs"><span className="text-muted-foreground">Artists</span><span className="font-medium">{stats.totalArtists.toLocaleString()}</span></div>
              <div className="flex justify-between text-xs"><span className="text-muted-foreground">Projects</span><span className="font-medium">{stats.totalProjects.toLocaleString()}</span></div>
              <div className="flex justify-between text-xs"><span className="text-muted-foreground">Verified Credits</span><span className="text-primary font-medium">{stats.verifiedCredits.toLocaleString()}</span></div>
            </div>
          )}
        </aside>

        {/* ── Center feed ── */}
        <main className="space-y-4 min-w-0">

          {/* Tab bar */}
          <div className="border border-border rounded-lg bg-card overflow-hidden">
            <div className="flex border-b border-border">
              {FEED_TABS.map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-1.5 px-4 py-3 text-[11px] font-semibold tracking-wider flex-1 justify-center transition-colors relative ${
                    activeTab === id
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{id}</span>
                  {activeTab === id && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-primary rounded-full" />
                  )}
                </button>
              ))}
            </div>

            {/* Post composer */}
            {user && (
              <div className="p-4">
                <div className="flex gap-3 items-center mb-3">
                  <Avatar name={user.name} size="md" />
                  <div className="flex-1 border border-border rounded-lg px-4 py-2.5 bg-background/50 cursor-text">
                    <p className="text-sm text-muted-foreground">Share an update, project, or industry insight...</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {[
                    { icon: Image, label: "Image" },
                    { icon: Video, label: "Video" },
                    { icon: Link2, label: "Link" },
                    { icon: BarChart2, label: "Poll" },
                    { icon: Tag, label: "Tag Project" },
                  ].map(({ icon: Icon, label }) => (
                    <button key={label} className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded hover:bg-muted/50 transition-colors">
                      <Icon className="w-3.5 h-3.5" /> {label}
                    </button>
                  ))}
                  <button
                    onClick={() => setLocation("/dashboard")}
                    className="ml-auto text-xs bg-primary text-primary-foreground px-4 py-1.5 rounded font-medium hover:opacity-90 transition-opacity"
                  >
                    Share Update
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Feed content */}
          {activeTab === "FEED" && (
            <>
              {/* Featured project update card — always show if we have feed data */}
              {feed && feed.length > 0 && (() => {
                const item = feed[0];
                return (
                  <div className="border border-border rounded-lg bg-card overflow-hidden">
                    <div className="flex items-center gap-2 px-4 pt-3 pb-2">
                      <span className="text-[10px] uppercase tracking-widest text-primary font-semibold border border-primary/30 px-2 py-0.5 rounded">
                        Featured Project Update
                      </span>
                    </div>
                    <div className="grid grid-cols-[1fr_auto] gap-4 px-4 pb-4">
                      {/* Left: film still + text */}
                      <div className="min-w-0">
                        {/* Film card */}
                        <Link href={`/projects/${item.projectId}`}>
                        <div className="rounded-lg overflow-hidden border border-border bg-zinc-900 mb-3 relative h-36 cursor-pointer hover:border-primary/40 hover:brightness-110 transition-all">
                          <div className="absolute inset-0 flex items-end p-3 bg-gradient-to-t from-black/80 via-black/20 to-transparent">
                            <div>
                              <p className="text-white font-bold text-sm tracking-wide uppercase">{item.project.title}</p>
                              <p className="text-white/50 text-[10px] uppercase tracking-wider">— {item.department}</p>
                            </div>
                          </div>
                          <div className="absolute inset-0 -z-10 bg-zinc-800 flex items-center justify-center">
                            <Film className="w-10 h-10 text-zinc-600" />
                          </div>
                          {/* Contributor avatars */}
                          <div className="absolute bottom-3 right-3 flex -space-x-1.5">
                            {[item.user.name, "M", "J"].map((n, i) => (
                              <div key={i} className="w-6 h-6 rounded-full bg-primary/30 border border-zinc-800 flex items-center justify-center text-[9px] font-bold text-primary">
                                {n.charAt(0)}
                              </div>
                            ))}
                            <div className="w-6 h-6 rounded-full bg-zinc-700 border border-zinc-800 flex items-center justify-center text-[9px] text-zinc-400">
                              +{Math.max(1, (feed.length - 1))}
                            </div>
                          </div>
                        </div>
                        </Link>
                        <p className="text-xs text-foreground/80 leading-relaxed">
                          I am incredibly proud to see my name listed in the credits for <em>'{item.project.title}'</em> as a{" "}
                          {item.role.toLowerCase()}! A truly wonderful project to have been a part of.
                        </p>
                      </div>
                      {/* Right: credits list */}
                      <div className="w-44 shrink-0 space-y-1.5 text-[11px]">
                        {[
                          { label: "Director", value: "Chris Sanders" },
                          { label: "Producer", value: "Jeff Hermann" },
                          { label: item.role, value: item.user.name, highlight: true },
                          { label: "Lead Animator", value: "Jane Doe" },
                          { label: "Lighting", value: "John Smith" },
                          { label: "FX Artist", value: "Sarah Chen" },
                        ].map((row) => (
                          <div key={row.label} className="flex justify-between gap-2">
                            <span className="text-muted-foreground truncate">{row.label}</span>
                            <span className={row.highlight ? "text-primary font-medium" : "text-foreground/70"}>{row.value}</span>
                          </div>
                        ))}
                        <div className="pt-2 mt-1 border-t border-border">
                          <Link href={`/projects/${item.projectId}`}>
                            <span className="inline-flex items-center gap-1 text-[10px] text-primary border border-primary/30 px-2 py-0.5 rounded hover:bg-primary/10 transition-colors cursor-pointer">
                              <Tag className="w-2.5 h-2.5" /> {item.project.title}
                            </span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Regular feed items */}
              {feedLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="border border-border rounded-lg bg-card p-4 animate-pulse">
                      <div className="flex gap-3">
                        <div className="w-9 h-9 rounded-full bg-muted shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-3 bg-muted rounded w-1/3" />
                          <div className="h-3 bg-muted rounded w-2/3" />
                          <div className="h-12 bg-muted rounded" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : feed && feed.length > 0 ? (
                <div className="space-y-3">
                  {feed.slice(1).map((item) => (
                    <div key={item.id} className="border border-border rounded-lg bg-card p-4 hover:border-border/60 transition-colors">
                      <div className="flex items-start gap-3">
                        <Link href={`/profile/${item.userId}`}>
                          <Avatar name={item.user.name} size="md" className="cursor-pointer hover:opacity-80 transition-opacity" />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Link href={`/profile/${item.userId}`}>
                              <span className="text-sm font-semibold text-foreground hover:text-primary transition-colors cursor-pointer">
                                {item.user.name}
                              </span>
                            </Link>
                            {item.user.isVerified && <CheckCircle className="w-3 h-3 text-primary" />}
                            <span className="text-xs text-muted-foreground">verified a credit</span>
                            <Clock className="w-3 h-3 text-muted-foreground ml-auto" />
                            <span className="text-xs text-muted-foreground">
                              {new Date(item.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <Link href={`/projects/${item.projectId}`}>
                          <div className="mt-2 border border-border/50 rounded-lg p-3 bg-background/30 cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all">
                            <p className="text-sm font-medium text-foreground">{item.role}</p>
                            <p className="text-xs text-muted-foreground">{item.department}</p>
                            {item.specificContribution && (
                              <p className="text-xs text-foreground/70 mt-1 italic">"{item.specificContribution}"</p>
                            )}
                            <span className="inline-flex items-center gap-1 mt-2 text-xs text-primary">
                              <Film className="w-3 h-3" /> {item.project.title}
                            </span>
                          </div>
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border border-border rounded-lg bg-card p-8 text-center">
                  <Film className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-medium">No credits yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Your story starts here. Claim your first credit.</p>
                  {user && (
                    <button onClick={() => setLocation("/dashboard")} className="mt-4 text-xs bg-primary text-primary-foreground px-4 py-2 rounded hover:opacity-90">
                      Claim a Credit
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {activeTab !== "FEED" && (
            <div className="border border-border rounded-lg bg-card p-10 text-center">
              <p className="text-sm text-muted-foreground">{activeTab} coming soon</p>
            </div>
          )}
        </main>

        {/* ── Right sidebar ── */}
        <aside className="hidden lg:flex flex-col gap-4">

          {/* Profile Insights */}
          {user && (
            <div className="border border-border rounded-lg bg-card p-4">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Profile Insights</p>
                <button className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground">
                  Last 30 days <ChevronDown className="w-3 h-3" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Profile Views", value: "1,248", pct: "+18%", up: true },
                  { label: "Project Views", value: "3,567", pct: "+24%", up: true },
                  { label: "Search Appearances", value: "892", pct: "+14%", up: true },
                ].map((stat) => (
                  <div key={stat.label} className="flex flex-col items-center text-center">
                    <Sparkline up={stat.up} />
                    <p className="text-sm font-bold text-foreground mt-0.5">{stat.value}</p>
                    <p className="text-[9px] text-muted-foreground leading-tight">{stat.label}</p>
                    <p className="text-[9px] text-green-500 mt-0.5">{stat.pct}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Talent Picks */}
          {recommended && recommended.length > 0 && (
            <div className="border border-border rounded-lg bg-card p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Top Talent Picks</p>
                <button className="text-[10px] text-primary hover:underline">View All</button>
              </div>
              <div className="space-y-3">
                {recommended.slice(0, 4).map((u) => (
                  <div key={u.id} className="flex items-center gap-2">
                    <Link href={`/profile/${u.id}`}>
                      <Avatar name={u.name} size="sm" className="cursor-pointer hover:opacity-80" />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{u.name}</p>
                      {u.specialty && <p className="text-[10px] text-muted-foreground truncate">{u.specialty}</p>}
                    </div>
                    <button className="text-[10px] border border-primary/50 text-primary px-2.5 py-1 rounded hover:bg-primary/10 transition-colors shrink-0">
                      Connect
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Featured Productions */}
          {featured && featured.length > 0 && (
            <div className="border border-border rounded-lg bg-card p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Featured Productions</p>
                <Link href="/explore" className="text-[10px] text-primary hover:underline">View All</Link>
              </div>
              <div className="space-y-3">
                {featured.slice(0, 3).map((p) => (
                  <Link href={`/projects/${p.id}`} key={p.id}>
                    <div className="flex gap-2 items-center hover:opacity-80 transition-opacity cursor-pointer group">
                      <div className="w-10 h-10 rounded bg-zinc-800 border border-border shrink-0 flex items-center justify-center">
                        <Film className="w-4 h-4 text-muted-foreground/50" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate group-hover:text-primary transition-colors">{p.title}</p>
                        {p.studio && <p className="text-[10px] text-muted-foreground truncate">by {p.studio}</p>}
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <Star className="w-3 h-3 text-primary fill-primary" />
                        <span className="text-[10px] text-muted-foreground">{p.rating.toFixed(1)}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Recent Activity */}
          <div className="border border-border rounded-lg bg-card p-4">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-3">Recent Activity</p>
            <div className="space-y-2.5">
              {[
                { text: "endorsed your skills in", highlight: "Lighting", time: "1h ago", avatar: "J" },
                { text: "viewed your profile", highlight: null, time: "3h ago", avatar: "M" },
                { text: "connected with you", highlight: null, time: "5h ago", avatar: "S" },
              ].map((a, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  <div className="w-6 h-6 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-[9px] font-bold text-primary shrink-0 mt-0.5">
                    {a.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-foreground/70 leading-relaxed">
                      <span className="font-medium text-foreground">{a.avatar === "J" ? "Jane Lee" : a.avatar === "M" ? "Maya R." : "Sara O."}</span>
                      {" "}{a.text}{" "}
                      {a.highlight && <span className="text-primary">{a.highlight}</span>}
                      {". "}
                      <span className="text-muted-foreground">{a.time}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </aside>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Link } from "wouter";
import { Search, Film, Users, CheckCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useListProjects, useListUsers } from "@workspace/api-client-react";

type Tab = "projects" | "artists";

export default function ExplorePage() {
  const [tab, setTab] = useState<Tab>("projects");
  const [query, setQuery] = useState("");

  const { data: projects, isLoading: projectsLoading } = useListProjects(
    query ? { q: query } : undefined,
  );
  const { data: users, isLoading: usersLoading } = useListUsers(
    query ? { q: query } : undefined,
  );

  return (
    <div className="min-h-screen bg-background pt-14">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-foreground mb-2">Explore</h1>
        <p className="text-sm text-muted-foreground mb-6">Discover projects and artists in the VFX & film industry.</p>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects or artists..."
            className="pl-9 bg-card border-border"
            data-testid="input-search"
          />
        </div>

        <div className="flex gap-4 border-b border-border mb-6">
          {(["projects", "artists"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`pb-2 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
                tab === t
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`tab-${t}`}
            >
              {t === "projects" ? <><Film className="inline w-3 h-3 mr-1" />Projects</> : <><Users className="inline w-3 h-3 mr-1" />Artists</>}
            </button>
          ))}
        </div>

        {tab === "projects" ? (
          projectsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {[1,2,3,4,5,6].map(i => (
                <div key={i} className="border border-border rounded-lg bg-card p-4 animate-pulse">
                  <div className="h-32 bg-muted rounded mb-3" />
                  <div className="h-4 bg-muted rounded w-2/3 mb-2" />
                  <div className="h-3 bg-muted rounded w-1/3" />
                </div>
              ))}
            </div>
          ) : projects && projects.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {projects.map((p) => (
                <Link href={`/projects/${p.id}`} key={p.id}>
                  <div className="border border-border rounded-lg bg-card overflow-hidden hover:border-primary/50 transition-colors cursor-pointer group" data-testid={`card-project-${p.id}`}>
                    <div className="h-36 bg-muted flex items-center justify-center group-hover:bg-muted/80 transition-colors">
                      <Film className="w-10 h-10 text-muted-foreground" />
                    </div>
                    <div className="p-4">
                      <p className="text-sm font-semibold text-foreground truncate">{p.title}</p>
                      {p.studio && <p className="text-xs text-muted-foreground mt-0.5">{p.studio}</p>}
                      {p.releaseYear && <p className="text-xs text-muted-foreground">{p.releaseYear}</p>}
                      <div className="flex items-center justify-between mt-2">
                        {p.genre && <span className="text-[10px] border border-border rounded px-1.5 py-0.5 text-muted-foreground">{p.genre}</span>}
                        <span className="text-[10px] text-muted-foreground ml-auto">{p.creditCount} credits</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Film className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No projects found{query ? ` for "${query}"` : ""}.</p>
            </div>
          )
        ) : (
          usersLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1,2,3,4].map(i => (
                <div key={i} className="border border-border rounded-lg bg-card p-4 animate-pulse flex gap-3">
                  <div className="w-12 h-12 rounded-full bg-muted shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-1/2" />
                    <div className="h-3 bg-muted rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : users && users.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {users.map((u) => (
                <Link href={`/profile/${u.id}`} key={u.id}>
                  <div className="border border-border rounded-lg bg-card p-4 hover:border-primary/50 transition-colors cursor-pointer flex gap-3 items-start" data-testid={`card-artist-${u.id}`}>
                    <div className="w-12 h-12 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-lg font-bold text-primary shrink-0">
                      {u.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <p className="text-sm font-semibold text-foreground truncate">{u.name}</p>
                        {u.isVerified && <CheckCircle className="w-3 h-3 text-primary shrink-0" />}
                      </div>
                      {u.specialty && <p className="text-xs text-primary mt-0.5">{u.specialty}</p>}
                      {u.location && <p className="text-xs text-muted-foreground mt-0.5">{u.location}</p>}
                      <p className="text-[10px] text-muted-foreground mt-1">{u.creditCount} verified credits</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No artists found{query ? ` for "${query}"` : ""}.</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}

import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, Link } from "wouter";
import { ArrowLeft, CheckCircle, Map, Film, Search, Play, Pause, Maximize2 } from "lucide-react";
import { useGetProject, getGetProjectQueryKey } from "@workspace/api-client-react";

type CreditWithUser = {
  id: number;
  userId: number;
  department: string;
  role: string;
  specificContribution: string | null;
  verificationStatus: string;
  user: { id: number; name: string; isVerified: boolean; specialty?: string | null };
};

type GroupedRole = {
  role: string;
  artists: CreditWithUser[];
};

const SPEED_OPTIONS = [0.5, 1, 1.5, 2] as const;

export default function TheaterPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = parseInt(id ?? "0");
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [activeView, setActiveView] = useState<"credits" | "map">("credits");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const isFullscreen = useRef(false);

  const { data: project, isLoading } = useGetProject(projectId, {
    query: { enabled: !!projectId, queryKey: getGetProjectQueryKey(projectId) },
  });

  const credits = (project?.credits as CreditWithUser[] | undefined)?.filter(
    (c) => c.verificationStatus === "verified",
  ) ?? [];

  const departments = [...new Set(credits.map((c) => c.department))].sort();

  // Group by department, then by role
  const grouped: Record<string, GroupedRole[]> = {};
  for (const dept of departments) {
    const deptCredits = credits.filter((c) => c.department === dept);
    const roleMap: Record<string, CreditWithUser[]> = {};
    for (const c of deptCredits) {
      if (!roleMap[c.role]) roleMap[c.role] = [];
      roleMap[c.role].push(c);
    }
    grouped[dept] = Object.entries(roleMap).map(([role, artists]) => ({ role, artists }));
  }

  // Auto-scroll logic
  const scroll = useCallback((timestamp: number) => {
    if (!scrollContainerRef.current) return;
    if (lastTimeRef.current === 0) lastTimeRef.current = timestamp;
    const delta = timestamp - lastTimeRef.current;
    lastTimeRef.current = timestamp;
    const speed = SPEED_OPTIONS[speedIdx];
    scrollContainerRef.current.scrollTop += (delta / 1000) * 60 * speed;
    rafRef.current = requestAnimationFrame(scroll);
  }, [speedIdx]);

  useEffect(() => {
    if (isPlaying) {
      lastTimeRef.current = 0;
      rafRef.current = requestAnimationFrame(scroll);
    } else {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    }
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [isPlaying, scroll]);

  function scrollToDept(dept: string) {
    const el = document.getElementById(`dept-${dept.replace(/\s+/g, "-")}`);
    if (el && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: el.offsetTop - 80,
        behavior: "smooth",
      });
    }
  }

  function cycleSpeed() {
    setSpeedIdx((i) => (i + 1) % SPEED_OPTIONS.length);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
      isFullscreen.current = true;
    } else {
      document.exitFullscreen?.();
      isFullscreen.current = false;
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <p className="text-white/40 text-sm mb-4">Project not found</p>
          <Link href="/explore" className="text-yellow-500 underline text-sm">Back to Explore</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black flex flex-col overflow-hidden" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>

      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 shrink-0 z-10">
        <Link href="/explore">
          <button
            className="flex items-center gap-2 text-xs text-white/40 hover:text-white transition-colors uppercase tracking-widest"
            data-testid="button-exit-theater"
          >
            <ArrowLeft className="w-3 h-3" />
            Exit Theater
          </button>
        </Link>

        {/* Credits / Map tabs */}
        <div className="flex items-center gap-1 bg-white/5 rounded-full p-1 border border-white/10">
          <button
            onClick={() => setActiveView("credits")}
            className={`flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-full transition-all ${
              activeView === "credits"
                ? "bg-yellow-600/80 text-white"
                : "text-white/40 hover:text-white"
            }`}
            data-testid="button-credits-tab"
          >
            <Film className="w-3 h-3" />
            Credits
          </button>
          <button
            onClick={() => setActiveView("map")}
            className={`flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-full transition-all ${
              activeView === "map"
                ? "bg-yellow-600/80 text-white"
                : "text-white/40 hover:text-white"
            }`}
            data-testid="button-map-tab"
          >
            <Map className="w-3 h-3" />
            Map
          </button>
        </div>

        <div className="w-24" />
      </div>

      {/* Main content area */}
      <div className="flex flex-1 overflow-hidden">

        {/* Scrollable credits */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto select-none"
          style={{ scrollbarWidth: "none" }}
          onMouseDown={() => setIsPlaying(false)}
        >
          {activeView === "credits" ? (
            <div className="max-w-3xl mx-auto px-8 py-8 pb-48">

              {/* Project title card */}
              <div className="text-center mb-24 mt-8">
                {project.studio && (
                  <p className="text-white/30 text-xs tracking-[0.5em] uppercase mb-4">{project.studio}</p>
                )}
                <h1 className="text-4xl font-bold text-white tracking-[0.15em] mb-2"
                  style={{ fontFamily: "Georgia, serif" }}>
                  {project.title}
                </h1>
                {project.releaseYear && (
                  <p className="text-white/30 text-xs tracking-widest">{project.releaseYear}</p>
                )}
              </div>

              {credits.length === 0 ? (
                <div className="text-center py-16">
                  <p className="text-white/30 text-sm">No verified credits yet</p>
                </div>
              ) : (
                departments.map((dept, deptIdx) => (
                  <div
                    key={dept}
                    id={`dept-${dept.replace(/\s+/g, "-")}`}
                    className="mb-24"
                    data-testid={`section-${dept}`}
                  >
                    {/* Department heading */}
                    <div className="text-center mb-10">
                      <h2 className="text-3xl font-bold text-yellow-500 tracking-[0.4em] uppercase mb-4"
                        style={{ fontFamily: "Georgia, serif" }}>
                        {dept}
                      </h2>
                      <div className="flex items-center justify-center gap-3">
                        <div className="h-px w-24 bg-yellow-500/40" />
                        <div className="w-1 h-1 rounded-full bg-yellow-500/40" />
                        <div className="h-px w-24 bg-yellow-500/40" />
                      </div>
                    </div>

                    {/* Roles and artists */}
                    <div className="space-y-8">
                      {grouped[dept]?.map(({ role, artists }) => (
                        <div key={role} className="text-center">
                          {/* Role sub-heading */}
                          <p className="text-white/50 text-[10px] tracking-[0.35em] uppercase mb-3">
                            {role}
                          </p>
                          {/* Artists */}
                          {artists.length === 1 ? (
                            <Link href={`/profile/${artists[0].userId}`}>
                              <p className="text-white text-2xl font-light tracking-wide hover:text-yellow-400 transition-colors cursor-pointer">
                                {artists[0].user.name}
                                {artists[0].user.isVerified && (
                                  <CheckCircle className="inline w-3.5 h-3.5 ml-2 text-yellow-500 align-middle" />
                                )}
                              </p>
                              {artists[0].specificContribution && (
                                <p className="text-white/25 text-xs tracking-wider mt-1 italic">
                                  {artists[0].specificContribution}
                                </p>
                              )}
                            </Link>
                          ) : (
                            <div className="flex flex-wrap justify-center gap-x-12 gap-y-4">
                              {artists.map((a) => (
                                <Link href={`/profile/${a.userId}`} key={a.id}>
                                  <div className="text-center cursor-pointer group">
                                    <p className="text-white text-xl font-light tracking-wide group-hover:text-yellow-400 transition-colors">
                                      {a.user.name}
                                      {a.user.isVerified && (
                                        <CheckCircle className="inline w-3 h-3 ml-1.5 text-yellow-500 align-middle" />
                                      )}
                                    </p>
                                    {a.specificContribution && (
                                      <p className="text-white/25 text-[10px] tracking-wider mt-0.5 italic">
                                        {a.specificContribution}
                                      </p>
                                    )}
                                  </div>
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}

              {/* End card */}
              <div className="text-center py-16">
                <div className="w-16 h-px bg-white/10 mx-auto mb-6" />
                <p className="text-white/15 text-xs tracking-[0.4em] uppercase">End Credits</p>
              </div>
            </div>
          ) : (
            /* Map view — visual dept overview */
            <div className="max-w-2xl mx-auto px-8 py-16">
              <h2 className="text-center text-white/30 text-xs tracking-[0.5em] uppercase mb-12">
                Department Map
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {departments.map((dept) => (
                  <button
                    key={dept}
                    onClick={() => { setActiveView("credits"); setTimeout(() => scrollToDept(dept), 100); }}
                    className="border border-white/10 rounded p-5 text-left hover:border-yellow-500/50 hover:bg-white/5 transition-all group"
                    data-testid={`map-dept-${dept}`}
                  >
                    <p className="text-yellow-500/80 text-xs tracking-[0.25em] uppercase mb-2 font-bold">{dept}</p>
                    <p className="text-white/30 text-xs">
                      {grouped[dept]?.reduce((acc, r) => acc + r.artists.length, 0)} artists
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right sidebar — department nav */}
        <div className="w-44 shrink-0 flex flex-col justify-center pr-6 hidden lg:flex">
          <ul className="space-y-2.5">
            {departments.map((dept) => {
              const isActive = false; // could track scroll position
              return (
                <li key={dept}>
                  <button
                    onClick={() => scrollToDept(dept)}
                    className="flex items-center gap-2 group text-left w-full"
                    data-testid={`nav-dept-${dept}`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white/20 group-hover:bg-yellow-500 transition-colors shrink-0" />
                    <span className="text-[11px] uppercase tracking-wider text-white/35 group-hover:text-yellow-400 transition-colors">
                      {dept}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Bottom playback controls */}
      <div className="flex items-center justify-end gap-3 px-6 py-4 shrink-0 border-t border-white/5">
        <button className="text-white/30 hover:text-white transition-colors" title="Search">
          <Search className="w-4 h-4" />
        </button>
        <button
          onClick={cycleSpeed}
          className="text-white/30 hover:text-white transition-colors text-xs tracking-wider font-mono w-10 text-center"
          title="Playback speed"
          data-testid="button-speed"
        >
          {SPEED_OPTIONS[speedIdx]}x
        </button>
        <button
          onClick={() => setIsPlaying((p) => !p)}
          className="text-white/50 hover:text-white transition-colors"
          title={isPlaying ? "Pause" : "Play"}
          data-testid="button-play"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
        <button
          onClick={toggleFullscreen}
          className="text-white/30 hover:text-white transition-colors"
          title="Fullscreen"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

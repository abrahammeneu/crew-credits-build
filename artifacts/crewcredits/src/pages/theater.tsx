import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useParams, Link } from "wouter";
import {
  ArrowLeft, CheckCircle, Map as MapIcon, Film, Search, Play, Pause, Maximize2,
  X, Eye, Heart, Image as ImageIcon, Grid3X3,
} from "lucide-react";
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

type GroupedRole = { role: string; artists: CreditWithUser[] };

type GalleryItem = {
  id: number;
  title: string;
  description: string | null;
  type: string;
  category: string | null;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  tags: string[];
  sceneName: string | null;
  shotCode: string | null;
  filmMinute: number | null;
  sequenceName: string | null;
  isFeatured: boolean;
  viewCount: number;
  likeCount: number;
  createdAt: string;
  user: { id: number; name: string; specialty: string | null; isVerified: boolean };
  character: { id: number; name: string; species: string | null; role: string | null } | null;
  collaborators: Array<{
    id: number;
    collaboratorName: string;
    collaboratorRole: string;
    collaboratorUserId: number | null;
    user: { id: number; name: string } | null;
  }>;
};

const SPEED_OPTIONS = [0.5, 1, 1.5, 2] as const;

const GALLERY_PLACEHOLDERS = [
  "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80",
  "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&q=80",
  "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80",
  "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=800&q=80",
  "https://images.unsplash.com/photo-1601158935942-52255782d322?w=800&q=80",
  "https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?w=800&q=80",
  "https://images.unsplash.com/photo-1614732414444-096e5f1122d5?w=800&q=80",
  "https://images.unsplash.com/photo-1635322966219-b75ed372eb01?w=800&q=80",
];

function getThumb(item: GalleryItem) {
  return item.thumbnailUrl || item.mediaUrl || GALLERY_PLACEHOLDERS[item.id % GALLERY_PLACEHOLDERS.length];
}

function getFullImg(item: GalleryItem) {
  return item.mediaUrl || item.thumbnailUrl || GALLERY_PLACEHOLDERS[item.id % GALLERY_PLACEHOLDERS.length];
}

function fmtMin(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}min`;
}

export default function TheaterPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = parseInt(id ?? "0");

  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [activeView, setActiveView] = useState<"credits" | "gallery" | "map">("credits");
  const [activeDept, setActiveDept] = useState<string>("");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const isFullscreen = useRef(false);

  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [characterFilter, setCharacterFilter] = useState<number | null>(null);
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);

  const { data: project, isLoading } = useGetProject(projectId, {
    query: { enabled: !!projectId, queryKey: getGetProjectQueryKey(projectId) },
  });

  const credits =
    (project?.credits as CreditWithUser[] | undefined)?.filter(
      (c) => c.verificationStatus === "verified",
    ) ?? [];

  const departments = useMemo(
    () => [...new Set(credits.map((c) => c.department))].sort(),
    [credits],
  );

  const grouped: Record<string, GroupedRole[]> = {};
  for (const dept of departments) {
    const dc = credits.filter((c) => c.department === dept);
    const rm: Record<string, CreditWithUser[]> = {};
    for (const c of dc) {
      if (!rm[c.role]) rm[c.role] = [];
      rm[c.role].push(c);
    }
    grouped[dept] = Object.entries(rm).map(([role, artists]) => ({ role, artists }));
  }

  useEffect(() => {
    if (activeView !== "gallery" || !projectId) return;
    setGalleryLoading(true);
    fetch(`/api/projects/${projectId}/gallery`)
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setGallery(data); })
      .catch(() => {})
      .finally(() => setGalleryLoading(false));
  }, [activeView, projectId]);

  // ── Scroll spy ──
  useEffect(() => {
    if (activeView !== "credits" || departments.length === 0) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    function onScroll() {
      const scrollTop = container!.scrollTop;
      let current = departments[0];
      for (const dept of departments) {
        const el = document.getElementById(`dept-${dept.replace(/\s+/g, "-")}`);
        if (el && el.offsetTop - 160 <= scrollTop) current = dept;
      }
      setActiveDept(current);
    }
    container.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => container.removeEventListener("scroll", onScroll);
  }, [activeView, departments]);

  const galleryCategories = [
    ...new Set(gallery.map((i) => i.category).filter(Boolean)),
  ] as string[];

  const galleryCharacters = (() => {
    const seen = new Map<number, NonNullable<GalleryItem["character"]>>();
    gallery
      .filter((i) => i.character)
      .forEach((i) => { if (!seen.has(i.character!.id)) seen.set(i.character!.id, i.character!); });
    return [...seen.values()];
  })();

  const filteredGallery = gallery.filter((item) => {
    if (categoryFilter && item.category !== categoryFilter) return false;
    if (characterFilter && item.character?.id !== characterFilter) return false;
    return true;
  });

  const [galleryFolderKey, setGalleryFolderKey] = useState<string | null>(null);

  type GalleryFolder = { key: string; name: string; label: string; items: GalleryItem[] };

  const galleryFolders = useMemo<GalleryFolder[]>(() => {
    const charFolders = new Map<number, GalleryFolder>();
    const seqFolders = new Map<string, GalleryFolder>();
    const generalItems: GalleryItem[] = [];
    for (const item of gallery) {
      if (item.character) {
        const cid = item.character.id;
        if (!charFolders.has(cid)) charFolders.set(cid, { key: `char:${cid}`, name: item.character.name, label: "Character", items: [] });
        charFolders.get(cid)!.items.push(item);
      } else if (item.sequenceName) {
        if (!seqFolders.has(item.sequenceName)) seqFolders.set(item.sequenceName, { key: `seq:${item.sequenceName}`, name: item.sequenceName, label: "Sequence", items: [] });
        seqFolders.get(item.sequenceName)!.items.push(item);
      } else {
        generalItems.push(item);
      }
    }
    const result: GalleryFolder[] = [...charFolders.values(), ...seqFolders.values()];
    if (generalItems.length > 0) result.push({ key: "general", name: "General Artwork", label: "Artwork", items: generalItems });
    return result;
  }, [gallery]);

  const activeFolder = galleryFolderKey ? galleryFolders.find(f => f.key === galleryFolderKey) ?? null : null;

  const scroll = useCallback((timestamp: number) => {
    if (!scrollContainerRef.current) return;
    if (lastTimeRef.current === 0) lastTimeRef.current = timestamp;
    const delta = timestamp - lastTimeRef.current;
    lastTimeRef.current = timestamp;
    scrollContainerRef.current.scrollTop += (delta / 1000) * 60 * SPEED_OPTIONS[speedIdx];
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
      scrollContainerRef.current.scrollTo({ top: el.offsetTop - 80, behavior: "smooth" });
    }
  }

  function cycleSpeed() { setSpeedIdx((i) => (i + 1) % SPEED_OPTIONS.length); }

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
    <div
      className="h-screen bg-black flex flex-col overflow-hidden"
      style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
    >
      {/* ── Subtle red ambient glow ── */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background: [
            "radial-gradient(ellipse 90% 55% at 50% 100%, rgba(110, 12, 12, 0.19) 0%, rgba(80, 8, 8, 0.07) 45%, transparent 70%)",
            "radial-gradient(ellipse 60% 40% at 50% 60%, rgba(60, 8, 8, 0.06) 0%, transparent 65%)",
          ].join(", "),
        }}
      />
      {/* ── Top bar ── */}
      <div className="flex items-center justify-between px-6 py-4 shrink-0 z-10">
        <Link href="/explore">
          <button className="flex items-center gap-2 text-xs text-white/40 hover:text-white transition-colors uppercase tracking-widest">
            <ArrowLeft className="w-3 h-3" />
            Exit Theater
          </button>
        </Link>

        <div className="flex items-center gap-1 bg-white/5 rounded-full p-1 border border-white/10">
          {(["credits", "gallery", "map"] as const).map((view) => {
            const Icon = view === "credits" ? Film : view === "gallery" ? Grid3X3 : MapIcon;
            const label = view.charAt(0).toUpperCase() + view.slice(1);
            return (
              <button
                key={view}
                onClick={() => setActiveView(view)}
                className={`flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-full transition-all ${
                  activeView === view
                    ? "bg-yellow-600/80 text-white"
                    : "text-white/40 hover:text-white"
                }`}
                data-testid={`button-${view}-tab`}
              >
                <Icon className="w-3 h-3" />
                {label}
              </button>
            );
          })}
        </div>

        <div className="w-24" />
      </div>

      {/* ── Gallery view ── */}
      {activeView === "gallery" ? (
        <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
          {galleryLoading ? (
            <div className="flex items-center justify-center py-32">
              <div className="w-6 h-6 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : gallery.length === 0 ? (
            <div className="text-center py-32">
              <ImageIcon className="w-10 h-10 text-white/10 mx-auto mb-4" />
              <p className="text-white/25 text-sm">No artwork has been uploaded for this project yet.</p>
              <p className="text-white/15 text-xs mt-2">Artists can upload work from their profile page.</p>
            </div>
          ) : activeFolder ? (
            /* ── Inside a folder ── */
            <div>
              {/* Breadcrumb */}
              <div className="px-8 py-4 flex items-center gap-3 border-b border-white/5">
                <button
                  onClick={() => setGalleryFolderKey(null)}
                  className="flex items-center gap-1.5 text-[10px] text-white/40 hover:text-yellow-400 transition-colors uppercase tracking-widest"
                >
                  <ArrowLeft className="w-3 h-3" />
                  All Folders
                </button>
                <span className="text-white/15 text-xs">/</span>
                <span className="text-[10px] text-yellow-400/80 uppercase tracking-widest">{activeFolder.name}</span>
                <span className="ml-auto text-[9px] text-white/20 uppercase tracking-widest">
                  {activeFolder.items.length} work{activeFolder.items.length !== 1 ? "s" : ""}
                </span>
              </div>
              {/* Items grid */}
              <div className="p-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {activeFolder.items.map((item) => (
                  <button
                    key={item.id}
                    className="relative group aspect-[4/3] overflow-hidden rounded bg-white/5 border border-white/[0.08] hover:border-yellow-500/40 transition-all"
                    onClick={() => setSelectedItem(item)}
                  >
                    <img src={getThumb(item)} alt={item.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute bottom-0 left-0 right-0 p-2.5 translate-y-1 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all">
                      <p className="text-white text-[11px] font-medium truncate" style={{ fontFamily: "Georgia, serif" }}>{item.title}</p>
                      <p className="text-white/55 text-[9px] truncate mt-0.5">{item.user.name}</p>
                    </div>
                    {item.isFeatured && <div className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-yellow-500" />}
                    {item.category && (
                      <div className="absolute top-2 right-2 text-[8px] px-1.5 py-0.5 rounded bg-black/60 text-white/60 border border-white/10 uppercase tracking-wider">
                        {item.category}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* ── Folder overview ── */
            <div className="p-8">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {galleryFolders.map((folder) => {
                  const thumbs = folder.items.slice(0, 4).map(getThumb);
                  return (
                    <button
                      key={folder.key}
                      onClick={() => setGalleryFolderKey(folder.key)}
                      className="group text-left rounded-xl overflow-hidden bg-white/[0.04] border border-white/[0.07] hover:border-yellow-500/35 hover:bg-white/[0.07] transition-all"
                    >
                      {/* Thumbnail mosaic */}
                      <div className="aspect-[4/3] relative overflow-hidden bg-black/40">
                        {thumbs.length === 1 ? (
                          <img src={thumbs[0]} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        ) : (
                          <div className="grid grid-cols-2 gap-px h-full">
                            {[0, 1, 2, 3].map((i) => (
                              <div key={i} className="overflow-hidden bg-black/30">
                                {thumbs[i] ? (
                                  <img src={thumbs[i]} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                                ) : (
                                  <div className="w-full h-full bg-white/5" />
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        {/* folder type badge */}
                        <div className="absolute top-2 left-2 text-[8px] px-1.5 py-0.5 rounded bg-black/70 text-white/50 border border-white/10 uppercase tracking-wider">
                          {folder.label}
                        </div>
                      </div>
                      {/* Folder info */}
                      <div className="px-3 py-2.5">
                        <p
                          className="text-sm font-semibold text-white/90 group-hover:text-yellow-300 transition-colors truncate"
                          style={{ fontFamily: "Georgia, serif" }}
                        >
                          {folder.name}
                        </p>
                        <p className="text-[10px] text-white/30 mt-0.5">
                          {folder.items.length} work{folder.items.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ── Credits + Map views ── */
        <div className="flex flex-1 overflow-hidden">
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto select-none"
            style={{ scrollbarWidth: "none" }}
            onMouseDown={() => setIsPlaying(false)}
          >
            {activeView === "credits" ? (
              <div className="max-w-3xl mx-auto px-8 py-8 pb-48">
                <div className="text-center mb-24 mt-8">
                  {project.studio && (
                    <p className="text-white/30 text-xs tracking-[0.5em] uppercase mb-4">{project.studio}</p>
                  )}
                  <h1
                    className="text-4xl font-bold text-white tracking-[0.15em] mb-2"
                    style={{ fontFamily: "Georgia, serif" }}
                  >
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
                  departments.map((dept) => (
                    <div
                      key={dept}
                      id={`dept-${dept.replace(/\s+/g, "-")}`}
                      className="mb-28"
                      data-testid={`section-${dept}`}
                    >
                      <div className="text-center mb-12">
                        <h2
                          className="text-5xl font-bold text-yellow-500 tracking-[0.45em] uppercase mb-6"
                          style={{
                            fontFamily: "Georgia, 'Times New Roman', serif",
                            textShadow: [
                              "0 0 30px rgba(234, 179, 8, 0.85)",
                              "0 0 60px rgba(234, 179, 8, 0.45)",
                              "0 0 100px rgba(234, 179, 8, 0.2)",
                              "0 0 160px rgba(234, 179, 8, 0.08)",
                            ].join(", "),
                          }}
                        >
                          {dept}
                        </h2>
                        <div
                          className="h-px w-72 mx-auto"
                          style={{
                            background: "linear-gradient(to right, transparent, rgba(234,179,8,0.55), transparent)",
                          }}
                        />
                      </div>
                      <div className="space-y-8">
                        {grouped[dept]?.map(({ role, artists }) => (
                          <div key={role} className="text-center">
                            <p className="text-white/50 text-[10px] tracking-[0.35em] uppercase mb-3">{role}</p>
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

                <div className="text-center py-16">
                  <div className="w-16 h-px bg-white/10 mx-auto mb-6" />
                  <p className="text-white/15 text-xs tracking-[0.4em] uppercase">End Credits</p>
                </div>
              </div>
            ) : (
              <div className="max-w-2xl mx-auto px-8 py-16">
                <h2 className="text-center text-white/30 text-xs tracking-[0.5em] uppercase mb-12">
                  Department Map
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  {departments.map((dept) => (
                    <button
                      key={dept}
                      onClick={() => { setActiveView("credits"); setTimeout(() => scrollToDept(dept), 100); }}
                      className="border border-white/10 rounded p-5 text-left hover:border-yellow-500/50 hover:bg-white/5 transition-all"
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

          {activeView === "credits" && (
            <div className="w-52 shrink-0 flex flex-col justify-center pr-8">
              <ul className="space-y-3">
                {departments.map((dept) => {
                  const isActive = activeDept === dept;
                  return (
                    <li key={dept}>
                      <button
                        onClick={() => scrollToDept(dept)}
                        className="flex items-center gap-2.5 group text-left w-full"
                        data-testid={`nav-dept-${dept}`}
                      >
                        <span
                          className={`shrink-0 transition-all duration-300 rounded-full ${
                            isActive
                              ? "w-2 h-2 bg-yellow-500"
                              : "w-1.5 h-1.5 bg-white/15 group-hover:bg-yellow-500/50"
                          }`}
                          style={isActive ? { boxShadow: "0 0 8px rgba(234,179,8,0.9), 0 0 16px rgba(234,179,8,0.4)" } : {}}
                        />
                        <span
                          className={`text-[11px] uppercase tracking-widest transition-all duration-300 leading-tight ${
                            isActive
                              ? "text-yellow-400 font-semibold"
                              : "text-white/30 group-hover:text-white/60"
                          }`}
                          style={isActive ? { textShadow: "0 0 14px rgba(234,179,8,0.55)" } : {}}
                        >
                          {dept}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* ── Floating cinema playback control (bottom-right) ── */}
      {activeView === "credits" && (
        <div
          className="fixed bottom-7 right-7 z-30 flex items-center gap-3 px-5 py-3 rounded-full"
          style={{
            background: "rgba(10,8,8,0.92)",
            border: "1px solid rgba(255,255,255,0.10)",
            backdropFilter: "blur(12px)",
            boxShadow: "0 0 40px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.04) inset",
          }}
        >
          {/* Speed */}
          <button
            onClick={cycleSpeed}
            className="text-white/40 hover:text-yellow-400 transition-colors text-[11px] font-mono tracking-wider w-8 text-center"
            title="Playback speed"
            data-testid="button-speed"
          >
            {SPEED_OPTIONS[speedIdx]}x
          </button>

          <div className="w-px h-4 bg-white/12" />

          {/* Play / Pause */}
          <button
            onClick={() => setIsPlaying((p) => !p)}
            className={`transition-all duration-200 ${
              isPlaying
                ? "text-yellow-400"
                : "text-white/55 hover:text-white"
            }`}
            title={isPlaying ? "Pause roll" : "Play credit roll"}
            data-testid="button-play"
            style={isPlaying ? { filter: "drop-shadow(0 0 6px rgba(234,179,8,0.7))" } : {}}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <div className="w-px h-4 bg-white/12" />

          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            className="text-white/30 hover:text-white/70 transition-colors"
            title="Fullscreen"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ── Gallery detail overlay ── */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/98 flex"
          onClick={() => setSelectedItem(null)}
        >
          <button
            className="absolute top-5 right-5 text-white/40 hover:text-white transition-colors z-10"
            onClick={() => setSelectedItem(null)}
          >
            <X className="w-5 h-5" />
          </button>

          {/* Image */}
          <div
            className="flex-1 flex items-center justify-center p-10"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={getFullImg(selectedItem)}
              alt={selectedItem.title}
              className="max-h-[85vh] max-w-full object-contain rounded"
              style={{ boxShadow: "0 0 100px rgba(0,0,0,0.9)" }}
            />
          </div>

          {/* Detail panel */}
          <div
            className="w-[340px] shrink-0 border-l border-white/[0.07] overflow-y-auto p-7 space-y-5"
            style={{ scrollbarWidth: "none" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Title & badges */}
            <div>
              <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                {selectedItem.type && (
                  <span className="text-[9px] uppercase tracking-widest text-white/30 border border-white/15 px-1.5 py-0.5 rounded">
                    {selectedItem.type}
                  </span>
                )}
                {selectedItem.category && (
                  <span className="text-[9px] uppercase tracking-widest text-yellow-400/70 border border-yellow-500/20 px-1.5 py-0.5 rounded">
                    {selectedItem.category}
                  </span>
                )}
                {selectedItem.isFeatured && (
                  <span className="text-[9px] uppercase tracking-widest text-yellow-300/40 border border-yellow-400/15 px-1.5 py-0.5 rounded">
                    Featured
                  </span>
                )}
              </div>
              <h2
                className="text-xl font-bold text-white leading-snug"
                style={{ fontFamily: "Georgia, serif" }}
              >
                {selectedItem.title}
              </h2>
              {selectedItem.description && (
                <p className="text-white/35 text-xs mt-2 leading-relaxed">{selectedItem.description}</p>
              )}
            </div>

            {/* Artist */}
            <div>
              <p className="text-[9px] text-white/25 uppercase tracking-widest mb-2">Artist</p>
              <Link href={`/profile/${selectedItem.user.id}`}>
                <div className="flex items-center gap-2.5 group cursor-pointer">
                  <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/60 text-xs font-semibold shrink-0">
                    {selectedItem.user.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p
                        className="text-white text-sm font-medium group-hover:text-yellow-400 transition-colors"
                        style={{ fontFamily: "Georgia, serif" }}
                      >
                        {selectedItem.user.name}
                      </p>
                      {selectedItem.user.isVerified && (
                        <CheckCircle className="w-3 h-3 text-yellow-500 shrink-0" />
                      )}
                    </div>
                    {selectedItem.user.specialty && (
                      <p className="text-white/35 text-[10px]">{selectedItem.user.specialty}</p>
                    )}
                  </div>
                </div>
              </Link>
            </div>

            {/* Character */}
            {selectedItem.character && (
              <div>
                <p className="text-[9px] text-white/25 uppercase tracking-widest mb-1.5">Character</p>
                <div className="flex items-center gap-1.5">
                  <span className="text-yellow-400/80 text-sm" style={{ fontFamily: "Georgia, serif" }}>
                    {selectedItem.character.name}
                  </span>
                  {selectedItem.character.species && (
                    <span className="text-white/30 text-xs">· {selectedItem.character.species}</span>
                  )}
                </div>
                {selectedItem.character.role && (
                  <p className="text-white/30 text-[10px] mt-0.5">{selectedItem.character.role}</p>
                )}
              </div>
            )}

            {/* Scene details */}
            {(selectedItem.sceneName || selectedItem.shotCode || selectedItem.sequenceName || selectedItem.filmMinute != null) && (
              <div>
                <p className="text-[9px] text-white/25 uppercase tracking-widest mb-2">Scene</p>
                <div className="space-y-1.5 text-[11px]">
                  {selectedItem.sceneName && (
                    <div className="flex gap-2">
                      <span className="text-white/25 w-16 shrink-0">Scene</span>
                      <span className="text-white/65">{selectedItem.sceneName}</span>
                    </div>
                  )}
                  {selectedItem.shotCode && (
                    <div className="flex gap-2">
                      <span className="text-white/25 w-16 shrink-0">Shot</span>
                      <span className="text-white/65 font-mono">{selectedItem.shotCode}</span>
                    </div>
                  )}
                  {selectedItem.sequenceName && (
                    <div className="flex gap-2">
                      <span className="text-white/25 w-16 shrink-0">Sequence</span>
                      <span className="text-white/65">{selectedItem.sequenceName}</span>
                    </div>
                  )}
                  {selectedItem.filmMinute != null && (
                    <div className="flex gap-2">
                      <span className="text-white/25 w-16 shrink-0">At</span>
                      <span className="text-white/65">~{fmtMin(selectedItem.filmMinute)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Collaborators */}
            {selectedItem.collaborators.length > 0 && (
              <div>
                <p className="text-[9px] text-white/25 uppercase tracking-widest mb-2">Credits</p>
                <div className="space-y-1.5">
                  {selectedItem.collaborators.map((c) => (
                    <div key={c.id} className="flex items-center justify-between text-[11px]">
                      {c.user ? (
                        <Link href={`/profile/${c.user.id}`}>
                          <span className="text-white/65 hover:text-yellow-400 transition-colors cursor-pointer">
                            {c.collaboratorName}
                          </span>
                        </Link>
                      ) : (
                        <span className="text-white/65">{c.collaboratorName}</span>
                      )}
                      <span className="text-white/30 ml-2">{c.collaboratorRole}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tags */}
            {selectedItem.tags.length > 0 && (
              <div>
                <p className="text-[9px] text-white/25 uppercase tracking-widest mb-2">Tags</p>
                <div className="flex flex-wrap gap-1">
                  {selectedItem.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[9px] px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/45"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Counts + date */}
            <div className="flex items-center gap-4 text-[11px] text-white/25 pt-2 border-t border-white/5">
              <span className="flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                {selectedItem.viewCount}
              </span>
              <span className="flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5" />
                {selectedItem.likeCount}
              </span>
              <span className="ml-auto text-[9px] text-white/15">
                {new Date(selectedItem.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

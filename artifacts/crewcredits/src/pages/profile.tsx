import { useState, useRef } from "react";
import { useParams, Link } from "wouter";
import {
  CheckCircle, MapPin, Globe, Linkedin, Film,
  Plus, Eye, Heart, ChevronLeft, ChevronRight,
  Layers, Video, Image as ImageIcon, Sparkles,
  X, Upload, ExternalLink, MoreHorizontal,
  Grid3X3, List, Star, UserPlus, MessageCircle,
  Award, Briefcase, Users,
} from "lucide-react";
import {
  useGetUser, getGetUserQueryKey,
  useGetUserPortfolio, getGetUserPortfolioQueryKey,
  useDeletePortfolioItem,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import UploadModal from "@/components/UploadModal";

type ProfileTab = "portfolio" | "credits" | "about";
type SortMode = "featured" | "recent" | "likes";
type ViewMode = "grid" | "list";

const PORTFOLIO_CATEGORIES = [
  "All", "Characters", "Environments", "Props & Vehicles",
  "Creatures", "Concept Art", "Lighting", "Animation",
  "VFX", "Compositing", "Other",
];

const PLACEHOLDER_IMAGES = [
  "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80",
  "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&q=80",
  "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80",
  "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=800&q=80",
  "https://images.unsplash.com/photo-1601158935942-52255782d322?w=800&q=80",
  "https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?w=800&q=80",
  "https://images.unsplash.com/photo-1614732414444-096e5f1122d5?w=800&q=80",
  "https://images.unsplash.com/photo-1635322966219-b75ed372eb01?w=800&q=80",
];

function getPlaceholder(id: number) {
  return PLACEHOLDER_IMAGES[id % PLACEHOLDER_IMAGES.length];
}

type PortfolioItemData = {
  id: number;
  userId: number;
  title: string;
  description: string | null;
  type: string;
  mediaUrl: string | null;
  beforeUrl: string | null;
  afterUrl: string | null;
  thumbnailUrl: string | null;
  tags: string[];
  category?: string | null;
  isFeatured: boolean;
  viewCount: number;
  likeCount: number;
  createdAt: string;
  sceneName?: string | null;
  shotCode?: string | null;
  sequenceName?: string | null;
  filmMinute?: number | null;
  characterId?: number | null;
  project?: { id: number; title: string; releaseYear: number | null; studio: string | null } | null;
};

// ── Before/After slider ──
function BeforeAfterSlider({ beforeUrl, afterUrl, title }: { beforeUrl: string; afterUrl: string; title: string }) {
  const [pos, setPos] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  function handleMouseMove(e: React.MouseEvent) {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setPos(Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)));
  }
  return (
    <div ref={containerRef} className="relative w-full aspect-video overflow-hidden cursor-col-resize rounded-lg select-none" onMouseMove={handleMouseMove}>
      <img src={afterUrl} alt="After" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={beforeUrl} alt="Before" className="w-full h-full object-cover" />
      </div>
      <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg" style={{ left: `${pos}%` }}>
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center">
          <ChevronLeft className="w-3 h-3 text-black" /><ChevronRight className="w-3 h-3 text-black" />
        </div>
      </div>
      <span className="absolute top-3 left-3 text-[10px] bg-black/60 text-white px-2 py-0.5 rounded uppercase tracking-wider">Before</span>
      <span className="absolute top-3 right-3 text-[10px] bg-black/60 text-white px-2 py-0.5 rounded uppercase tracking-wider">After</span>
    </div>
  );
}

// ── Lightbox ──
function Lightbox({ item, onClose }: { item: PortfolioItemData; onClose: () => void }) {
  const imageUrl = item.mediaUrl || getPlaceholder(item.id);
  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4" onClick={onClose}>
      <div className="max-w-5xl w-full" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-white font-semibold text-lg">{item.title}</h3>
            {item.project && (
              <p className="text-white/50 text-sm flex items-center gap-1.5 mt-0.5">
                <Film className="w-3.5 h-3.5" />
                {item.project.title}{item.project.releaseYear ? ` · ${item.project.releaseYear}` : ""}
                {item.sceneName && <span className="text-primary/70 ml-1">· {item.sceneName}</span>}
              </p>
            )}
          </div>
          <button onClick={onClose} className="text-white/50 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        {item.type === "breakdown" && item.beforeUrl && item.afterUrl ? (
          <BeforeAfterSlider beforeUrl={item.beforeUrl} afterUrl={item.afterUrl} title={item.title} />
        ) : (
          <img src={imageUrl} alt={item.title} className="w-full rounded-lg object-contain max-h-[70vh]" />
        )}
        {item.description && <p className="text-white/60 text-sm mt-4 leading-relaxed">{item.description}</p>}
        <div className="flex items-center gap-4 mt-4">
          {item.tags.map((t) => (
            <span key={t} className="text-xs text-white/40 border border-white/10 px-2 py-0.5 rounded-full">{t}</span>
          ))}
          <div className="ml-auto flex items-center gap-4 text-white/40 text-xs">
            <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" />{item.viewCount.toLocaleString()}</span>
            <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5" />{item.likeCount.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Portfolio Card (grid view) ──
function PortfolioCard({ item, onClick, isOwn, onDelete, isVerifiedCredit = false }: {
  item: PortfolioItemData; onClick: () => void; isOwn: boolean;
  onDelete: (id: number) => void; isVerifiedCredit?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const imageUrl = item.mediaUrl || getPlaceholder(item.id);
  const typeIcon = { image: <ImageIcon className="w-3 h-3" />, video: <Video className="w-3 h-3" />, breakdown: <Layers className="w-3 h-3" />, personal: <Sparkles className="w-3 h-3" /> }[item.type] ?? <ImageIcon className="w-3 h-3" />;

  return (
    <div
      className="relative group rounded-lg overflow-hidden bg-zinc-900 cursor-pointer border border-transparent hover:border-primary/30 transition-all"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setMenuOpen(false); }}
      onClick={onClick}
    >
      <div className="aspect-[4/3] relative overflow-hidden">
        {item.type === "breakdown" && item.beforeUrl && item.afterUrl && hovered ? (
          <div className="absolute inset-0" onClick={(e) => e.stopPropagation()}>
            <BeforeAfterSlider beforeUrl={item.beforeUrl} afterUrl={item.afterUrl} title={item.title} />
          </div>
        ) : (
          <img
            src={imageUrl} alt={item.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(e) => { (e.target as HTMLImageElement).src = getPlaceholder(item.id + 1); }}
          />
        )}

        {/* Hover overlay */}
        <div className={`absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-3 transition-opacity ${hovered ? "opacity-100" : "opacity-0"}`}>
          <p className="text-white font-semibold text-sm truncate">{item.title}</p>
          {item.project && <p className="text-white/50 text-xs truncate">{item.project.title}</p>}
          {(item.sceneName || item.shotCode) && (
            <p className="text-primary/80 text-[10px] truncate mt-0.5">
              {[item.sceneName, item.shotCode].filter(Boolean).join(" · ")}
            </p>
          )}
          <div className="flex items-center gap-3 mt-1.5 text-white/60 text-xs">
            <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{item.viewCount.toLocaleString()}</span>
            <span className="flex items-center gap-1"><Heart className="w-3 h-3" />{item.likeCount.toLocaleString()}</span>
          </div>
        </div>

        {/* Top badges */}
        {item.isFeatured && (
          <span className="absolute top-2 left-2 text-[9px] bg-primary/90 text-black px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">Featured</span>
        )}
        {isVerifiedCredit && !item.isFeatured && (
          <span className="absolute top-2 left-2 text-[9px] bg-emerald-500/90 text-white px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">Official Credit</span>
        )}
        <button className="absolute top-2 right-2 w-6 h-6 bg-black/50 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:text-primary text-white/60">
          <Star className="w-3 h-3" />
        </button>
        <span className="absolute bottom-2 left-2 bg-black/60 text-white/70 text-[9px] px-1.5 py-0.5 rounded flex items-center gap-0.5">
          {typeIcon} {item.type}
        </span>

        {/* Owner menu */}
        {isOwn && (
          <button
            className="absolute bottom-2 right-2 w-6 h-6 rounded bg-black/60 text-white/60 hover:text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>
        )}
        {menuOpen && (
          <div className="absolute bottom-9 right-2 bg-card border border-border rounded shadow-lg overflow-hidden z-10" onClick={(e) => e.stopPropagation()}>
            <button className="flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-muted w-full" onClick={() => onDelete(item.id)}>
              <X className="w-3 h-3" /> Delete
            </button>
          </div>
        )}
      </div>

      {/* Tags row */}
      {item.tags.length > 0 && (
        <div className="px-2 py-1.5 flex gap-1 flex-wrap">
          {item.tags.slice(0, 3).map((t) => (
            <span key={t} className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">{t}</span>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Portfolio List Row ──
function PortfolioListRow({ item, onClick, isOwn, onDelete }: {
  item: PortfolioItemData; onClick: () => void; isOwn: boolean; onDelete: (id: number) => void;
}) {
  const imageUrl = item.mediaUrl || getPlaceholder(item.id);
  return (
    <div className="flex items-center gap-4 p-3 rounded-lg bg-zinc-900 border border-transparent hover:border-primary/20 cursor-pointer group transition-all" onClick={onClick}>
      <div className="w-20 h-14 rounded overflow-hidden shrink-0">
        <img src={imageUrl} alt={item.title} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = getPlaceholder(item.id + 1); }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
        {item.project && <p className="text-xs text-muted-foreground truncate">{item.project.title}</p>}
        <div className="flex gap-1 mt-1 flex-wrap">
          {item.tags.slice(0, 3).map((t) => (
            <span key={t} className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">{t}</span>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3 text-muted-foreground text-xs shrink-0">
        <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{item.viewCount.toLocaleString()}</span>
        <span className="flex items-center gap-1"><Heart className="w-3 h-3" />{item.likeCount.toLocaleString()}</span>
        {isOwn && (
          <button className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-400 p-1" onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}>
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

const DEPT_COLORS: Record<string, string> = {
  Animation: "text-blue-400", VFX: "text-purple-400",
  "Visual Effects": "text-purple-400", Lighting: "text-yellow-400",
  Modeling: "text-green-400", Rigging: "text-orange-400",
  FX: "text-cyan-400", Rendering: "text-pink-400",
};
function getDeptColor(dept: string) { return DEPT_COLORS[dept] ?? "text-primary"; }

// ── Main page ──
export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const userId = parseInt(id ?? "0");
  const { user: me, token } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<ProfileTab>("portfolio");
  const [lightboxItem, setLightboxItem] = useState<PortfolioItemData | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortMode, setSortMode] = useState<SortMode>("featured");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const { data: user, isLoading } = useGetUser(userId, {
    query: { enabled: !!userId, queryKey: getGetUserQueryKey(userId) },
  });
  const { data: portfolio = [] } = useGetUserPortfolio(userId, {
    query: { enabled: !!userId, queryKey: getGetUserPortfolioQueryKey(userId) },
  });

  const deleteItem = useDeletePortfolioItem();
  const isOwn = me?.id === userId;
  const skills: string[] = (user as any)?.skills ?? [];
  const availability: string | null = (user as any)?.availability ?? null;

  function handleUploadComplete(_count: number) {
    queryClient.invalidateQueries({ queryKey: getGetUserPortfolioQueryKey(userId) });
    setTimeout(() => setShowUploadModal(false), 1200);
  }

  async function handleDelete(itemId: number) {
    await deleteItem.mutateAsync({ id: itemId });
    queryClient.invalidateQueries({ queryKey: getGetUserPortfolioQueryKey(userId) });
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pt-14 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background pt-14 flex items-center justify-center">
        <div className="text-center">
          <p className="text-foreground">Artist not found</p>
          <Link href="/explore" className="text-primary underline text-sm mt-2 block">Browse artists</Link>
        </div>
      </div>
    );
  }

  const verifiedCredits = user.credits?.filter((c) => c.verificationStatus === "verified") ?? [];
  const pendingCredits = user.credits?.filter((c) => c.verificationStatus === "pending") ?? [];

  // Filter + sort portfolio
  const filteredPortfolio = (portfolio as PortfolioItemData[]).filter((item) => {
    if (categoryFilter === "All") return true;
    const cat = item.category?.toLowerCase() ?? "";
    const tags = item.tags.map((t) => t.toLowerCase());
    return cat.includes(categoryFilter.toLowerCase()) || tags.some((t) => t.includes(categoryFilter.toLowerCase()));
  });

  const sortedPortfolio = [...filteredPortfolio].sort((a, b) => {
    if (sortMode === "featured") return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
    if (sortMode === "likes") return b.likeCount - a.likeCount;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  // Hero banner: up to 5 items with images
  const heroItems = (portfolio as PortfolioItemData[])
    .filter((p) => p.mediaUrl || true)
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-background pt-14">
      {lightboxItem && <Lightbox item={lightboxItem} onClose={() => setLightboxItem(null)} />}
      {showUploadModal && (
        <UploadModal
          onClose={() => setShowUploadModal(false)}
          onComplete={handleUploadComplete}
          authToken={token ?? ""}
        />
      )}

      {/* ── Hero banner ── */}
      <div className="relative h-52 bg-zinc-950 overflow-hidden border-b border-border">
        {heroItems.length > 0 ? (
          <div className="flex h-full gap-0.5">
            {heroItems.map((item, i) => (
              <div
                key={item.id}
                className={`relative overflow-hidden ${i === 0 ? "flex-[2]" : "flex-1"}`}
              >
                <img
                  src={item.mediaUrl || getPlaceholder(item.id)}
                  alt={item.title}
                  className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = getPlaceholder(item.id); }}
                />
                <div className="absolute inset-0 bg-black/30" />
                {i === 0 && item.project && (
                  <div className="absolute bottom-4 left-4">
                    <p className="text-[10px] text-primary/80 uppercase tracking-widest font-semibold mb-0.5">Featured Project</p>
                    <p className="text-white font-bold text-sm uppercase tracking-wide">{item.project.title}</p>
                    <p className="text-white/50 text-xs">{item.project.studio ?? ""}{item.project.studio && item.project.releaseYear ? " · " : ""}{item.project.releaseYear ?? ""}</p>
                    <Link href={`/projects/${item.project.id}`} className="text-[10px] text-primary hover:underline mt-1 inline-block">View Project →</Link>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-zinc-800 via-zinc-900 to-black">
            <div className="absolute inset-0 opacity-10"
              style={{ backgroundImage: "repeating-linear-gradient(45deg,#fff 0,#fff 1px,transparent 0,transparent 50%)", backgroundSize: "8px 8px" }} />
            {isOwn && (
              <div className="absolute inset-0 flex items-center justify-center">
                <button className="flex items-center gap-2 text-sm text-muted-foreground border border-border hover:border-primary/50 hover:text-primary px-4 py-2 rounded transition-colors">
                  <Upload className="w-4 h-4" /> Add Cover Image
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Main layout ── */}
      <div className="max-w-7xl mx-auto px-4 py-8 flex gap-8 items-start">

        {/* ── Left: main content ── */}
        <div className="flex-1 min-w-0">

          {/* Portfolio header */}
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <div>
              <h2 className="text-xl font-bold text-foreground">Portfolio
                <span className="ml-2 text-sm font-normal text-muted-foreground">{portfolio.length} artworks</span>
              </h2>
            </div>
            {isOwn && (
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex items-center gap-1.5 bg-primary text-primary-foreground text-sm px-4 py-2 rounded font-medium hover:opacity-90 transition-opacity"
                data-testid="button-add-work"
              >
                <Plus className="w-4 h-4" /> Add Work
              </button>
            )}
          </div>

          {/* Tab bar */}
          <div className="flex border-b border-border mb-5 gap-1">
            {(["portfolio", "about", "credits"] as ProfileTab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`py-2 px-4 text-sm font-semibold capitalize tracking-wide relative transition-colors ${
                  tab === t ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t === "portfolio" ? "Portfolio" : t === "credits" ? "Credits" : "About"}
                {tab === t && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />}
              </button>
            ))}
            <button className="py-2 px-4 text-sm text-muted-foreground/40 cursor-not-allowed capitalize">
              Marketplace
            </button>
          </div>

          {/* ── PORTFOLIO TAB ── */}
          {tab === "portfolio" && (
            <>
              {/* Category filter pills */}
              <div className="flex gap-2 mb-4 flex-wrap">
                {PORTFOLIO_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                      categoryFilter === cat
                        ? "bg-primary text-primary-foreground border-primary"
                        : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Sort + view toggle */}
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs text-muted-foreground">{sortedPortfolio.length} result{sortedPortfolio.length !== 1 ? "s" : ""}</p>
                <div className="flex items-center gap-3">
                  <select
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className="text-xs bg-card border border-border rounded px-3 py-1.5 text-muted-foreground hover:border-primary/50 transition-colors focus:outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="featured">Featured</option>
                    <option value="recent">Recent</option>
                    <option value="likes">Most Liked</option>
                  </select>
                  <div className="flex rounded border border-border overflow-hidden">
                    <button onClick={() => setViewMode("grid")} className={`p-1.5 transition-colors ${viewMode === "grid" ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                      <Grid3X3 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setViewMode("list")} className={`p-1.5 transition-colors ${viewMode === "list" ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Empty state */}
              {portfolio.length === 0 ? (
                <div className="border border-border rounded-xl bg-zinc-950 overflow-hidden">
                  <div className="py-16 px-8 flex flex-col items-center text-center">
                    <div className="relative w-24 h-24 mb-6">
                      <div className="absolute inset-0 rounded-full bg-primary/5 animate-pulse" />
                      <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center">
                        <span className="text-4xl font-black text-primary/60">C</span>
                      </div>
                      <ImageIcon className="absolute -top-1 -right-1 w-5 h-5 text-primary/50" />
                      <Film className="absolute -bottom-1 -left-1 w-5 h-5 text-primary/50" />
                      <Star className="absolute top-1/2 -translate-y-1/2 -right-3 w-4 h-4 text-primary/40" />
                    </div>
                    <h3 className="text-xl font-bold text-foreground mb-2">
                      {isOwn ? "Your portfolio is waiting to be seen." : "No portfolio works yet."}
                    </h3>
                    <p className="text-sm text-muted-foreground max-w-sm mb-6">
                      {isOwn
                        ? "Showcase your best work, get credit for your contributions, and connect with studios and collaborators."
                        : "This artist hasn't added portfolio works yet."}
                    </p>
                    {isOwn && (
                      <>
                        <button
                          onClick={() => setShowUploadModal(true)}
                          className="flex items-center gap-2 bg-primary text-primary-foreground font-semibold px-6 py-3 rounded hover:opacity-90 transition-opacity mb-3"
                        >
                          <Upload className="w-4 h-4" /> Upload Your First Project
                        </button>
                        <p className="text-xs text-primary/60 hover:text-primary cursor-pointer">Learn how portfolios work on CrewCredits →</p>
                      </>
                    )}
                  </div>
                </div>
              ) : viewMode === "grid" ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {sortedPortfolio.map((item) => (
                    <PortfolioCard
                      key={item.id}
                      item={item}
                      onClick={() => setLightboxItem(item)}
                      isOwn={isOwn}
                      onDelete={handleDelete}
                      isVerifiedCredit={verifiedCredits.some((c) => c.projectId === item.project?.id)}
                    />
                  ))}
                  {isOwn && (
                    <button
                      onClick={() => setShowUploadModal(true)}
                      className="aspect-[4/3] rounded-lg border-2 border-dashed border-border hover:border-primary/50 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary transition-colors"
                    >
                      <Plus className="w-6 h-6" />
                      <span className="text-xs">Add Work</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {sortedPortfolio.map((item) => (
                    <PortfolioListRow key={item.id} item={item} onClick={() => setLightboxItem(item)} isOwn={isOwn} onDelete={handleDelete} />
                  ))}
                </div>
              )}
            </>
          )}

          {/* ── CREDITS TAB ── */}
          {tab === "credits" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xs font-semibold text-foreground uppercase tracking-widest mb-4">
                  Verified Credits <span className="text-muted-foreground font-normal">({verifiedCredits.length})</span>
                </h2>
                {verifiedCredits.length === 0 ? (
                  <div className="border border-border rounded-lg bg-card p-8 text-center">
                    <Film className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">No verified credits yet.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {verifiedCredits.map((credit) => (
                      <div key={credit.id} className="border border-border rounded-lg bg-card p-4 hover:border-border/60 transition-colors" data-testid={`credit-${credit.id}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-[10px] font-bold uppercase tracking-wider ${getDeptColor(credit.department)}`}>{credit.department}</span>
                              <span className="text-[10px] text-muted-foreground">/</span>
                              <span className="text-sm font-medium text-foreground">{credit.role}</span>
                            </div>
                            {credit.specificContribution && (
                              <p className="text-xs text-muted-foreground italic mt-1">"{credit.specificContribution}"</p>
                            )}
                            <Link href={`/projects/${credit.projectId}`}>
                              <span className="inline-flex items-center gap-1 mt-2 text-xs text-primary hover:underline cursor-pointer">
                                <Film className="w-3 h-3" /> {credit.project.title}
                                {credit.project.releaseYear && ` (${credit.project.releaseYear})`}
                              </span>
                            </Link>
                          </div>
                          <span className="shrink-0 flex items-center gap-1 text-[10px] text-primary border border-primary/30 bg-primary/10 rounded px-1.5 py-0.5">
                            <CheckCircle className="w-3 h-3" /> Verified
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {pendingCredits.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold text-foreground uppercase tracking-widest mb-4">
                    Pending Review <span className="text-muted-foreground font-normal">({pendingCredits.length})</span>
                  </h2>
                  <div className="space-y-2">
                    {pendingCredits.map((credit) => (
                      <div key={credit.id} className="border border-border/50 rounded-lg bg-card/50 p-4 opacity-60">
                        <span className="text-xs text-muted-foreground">{credit.department} / {credit.role}</span>
                        <Link href={`/projects/${credit.projectId}`}>
                          <span className="block text-xs text-primary hover:underline cursor-pointer mt-1">{credit.project.title}</span>
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── ABOUT TAB ── */}
          {tab === "about" && (
            <div className="max-w-2xl space-y-6">
              {user.bio && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Bio</h2>
                  <p className="text-sm text-foreground/80 leading-relaxed" data-testid="text-bio">{user.bio}</p>
                </div>
              )}
              {skills.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Skills</h2>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((s) => (
                      <span key={s} className="text-xs px-3 py-1.5 rounded bg-muted border border-border text-foreground/80">{s}</span>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Links</h2>
                <div className="space-y-2">
                  {user.websiteUrl && (
                    <a href={user.websiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                      <Globe className="w-4 h-4" /> {user.websiteUrl}<ExternalLink className="w-3 h-3 opacity-50" />
                    </a>
                  )}
                  {user.linkedinUrl && (
                    <a href={user.linkedinUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                      <Linkedin className="w-4 h-4" /> LinkedIn<ExternalLink className="w-3 h-3 opacity-50" />
                    </a>
                  )}
                  {!user.websiteUrl && !user.linkedinUrl && (
                    <p className="text-sm text-muted-foreground">No links added yet.</p>
                  )}
                </div>
              </div>
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Member Since</h2>
                <p className="text-sm text-foreground/70">{new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
              </div>
            </div>
          )}
        </div>

        {/* ── Right: Sidebar ── */}
        <div className="w-72 shrink-0 space-y-5">

          {/* Profile card */}
          <div className="bg-zinc-900 border border-border rounded-xl overflow-hidden">
            {/* Avatar */}
            <div className="p-5 text-center relative">
              <div className="relative inline-block mb-3">
                <div className="w-20 h-20 rounded-full bg-primary/20 border-4 border-zinc-900 flex items-center justify-center text-3xl font-bold text-primary mx-auto shadow-lg">
                  {user.name.charAt(0)}
                </div>
                {user.isVerified && (
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-primary rounded-full flex items-center justify-center border-2 border-zinc-900">
                    <CheckCircle className="w-3.5 h-3.5 text-black" />
                  </div>
                )}
                {availability === "available" && (
                  <span className="absolute top-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-zinc-900" />
                )}
              </div>
              <h1 className="text-base font-bold text-foreground" data-testid="text-username">{user.name}</h1>
              {user.specialty && <p className="text-xs text-primary mt-0.5" data-testid="text-specialty">{user.specialty}</p>}
              {user.location && (
                <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground mt-1.5">
                  <MapPin className="w-3 h-3" /> {user.location}
                </p>
              )}
              {user.websiteUrl && (
                <a href={user.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center justify-center gap-1 mt-1">
                  <Globe className="w-3 h-3" />
                  {user.websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </a>
              )}
              {availability === "available" && (
                <span className="mt-2 inline-block text-[10px] bg-green-500/10 text-green-400 border border-green-500/20 px-2 py-0.5 rounded-full">
                  Available for work
                </span>
              )}
            </div>

            {/* Action buttons */}
            <div className="px-4 pb-4 flex gap-2">
              {isOwn ? (
                <button
                  onClick={() => setShowUploadModal(true)}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-primary text-primary-foreground text-xs px-3 py-2 rounded font-semibold hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Work
                </button>
              ) : (
                <>
                  <button className="flex-1 flex items-center justify-center gap-1.5 bg-primary text-primary-foreground text-xs px-3 py-2 rounded font-semibold hover:opacity-90 transition-opacity">
                    <UserPlus className="w-3.5 h-3.5" /> Follow
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-1.5 border border-border text-foreground text-xs px-3 py-2 rounded font-semibold hover:border-primary/50 transition-colors">
                    <MessageCircle className="w-3.5 h-3.5" /> Message
                  </button>
                </>
              )}
            </div>

            {/* Followers */}
            <div className="px-4 pb-4 flex items-center gap-1 text-xs text-muted-foreground border-t border-border pt-3">
              <Users className="w-3 h-3 mr-1" />
              <span className="text-foreground font-medium">0</span> followers
              <span className="mx-1">·</span>
              <span className="text-foreground font-medium">0</span> following
            </div>
          </div>

          {/* Social profiles */}
          {(user.websiteUrl || user.linkedinUrl) && (
            <div className="bg-zinc-900 border border-border rounded-xl p-4">
              <h3 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-3">Social Profiles</h3>
              <div className="flex gap-2">
                {user.websiteUrl && (
                  <a href={user.websiteUrl} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded bg-muted hover:bg-primary/10 border border-border hover:border-primary/30 flex items-center justify-center text-muted-foreground hover:text-primary transition-colors">
                    <Globe className="w-3.5 h-3.5" />
                  </a>
                )}
                {user.linkedinUrl && (
                  <a href={user.linkedinUrl} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded bg-muted hover:bg-primary/10 border border-border hover:border-primary/30 flex items-center justify-center text-muted-foreground hover:text-primary transition-colors">
                    <Linkedin className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Skills */}
          {skills.length > 0 && (
            <div className="bg-zinc-900 border border-border rounded-xl p-4">
              <h3 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-3">Skills</h3>
              <div className="flex flex-wrap gap-1.5">
                {skills.slice(0, 8).map((s) => (
                  <span key={s} className="text-[10px] px-2 py-1 rounded bg-muted border border-border text-foreground/70">{s}</span>
                ))}
                {skills.length > 8 && (
                  <span className="text-[10px] px-2 py-1 rounded bg-muted border border-border text-primary cursor-pointer">+{skills.length - 8}</span>
                )}
              </div>
            </div>
          )}

          {/* Top Credits */}
          {verifiedCredits.length > 0 && (
            <div className="bg-zinc-900 border border-border rounded-xl p-4">
              <h3 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-3">Top Credits</h3>
              <div className="space-y-2.5">
                {verifiedCredits.slice(0, 4).map((credit) => (
                  <Link key={credit.id} href={`/projects/${credit.projectId}`}>
                    <div className="flex items-center gap-2.5 group cursor-pointer">
                      <div className="w-9 h-9 rounded bg-zinc-800 border border-border flex items-center justify-center shrink-0 overflow-hidden group-hover:border-primary/30 transition-colors">
                        <Film className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate group-hover:text-primary transition-colors">{credit.project.title}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{credit.project.studio ?? credit.department}</p>
                      </div>
                      <span className="text-[10px] text-muted-foreground shrink-0">{credit.project.releaseYear ?? ""}</span>
                    </div>
                  </Link>
                ))}
                {verifiedCredits.length > 4 && (
                  <button onClick={() => setTab("credits")} className="text-[10px] text-primary hover:underline w-full text-left pt-1">
                    View all credits →
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Stats bar ── */}
      <div className="border-t border-border bg-zinc-950 mt-4">
        <div className="max-w-7xl mx-auto px-4 py-5 flex items-center gap-12">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Award className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-base font-bold text-foreground" data-testid="text-credit-count">{user.creditCount}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Official Credits</p>
              <p className="text-[9px] text-muted-foreground/50">on CrewCredits</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Film className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-base font-bold text-foreground">{verifiedCredits.length > 0 ? [...new Set(verifiedCredits.map(c => c.projectId))].length : 0}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Projects</p>
              <p className="text-[9px] text-muted-foreground/50">Completed</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Briefcase className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-base font-bold text-foreground">{portfolio.length}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Works</p>
              <p className="text-[9px] text-muted-foreground/50">In Portfolio</p>
            </div>
          </div>
          {verifiedCredits.length > 0 && (
            <div className="ml-auto">
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-2">Studios Collaborated</p>
              <div className="flex items-center gap-3">
                {[...new Set(verifiedCredits.map(c => c.project.studio).filter(Boolean))].slice(0, 4).map((studio) => (
                  <span key={studio} className="text-xs font-bold text-foreground/40 uppercase tracking-wider">{studio?.split(" ")[0]}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

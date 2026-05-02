import { useState, useRef } from "react";
import { useParams, Link, useLocation } from "wouter";
import {
  CheckCircle, MapPin, Globe, Linkedin, Film,
  Plus, Eye, Heart, Tag, ChevronLeft, ChevronRight,
  Layers, Video, Image as ImageIcon, Sparkles,
  Edit3, X, Upload, ExternalLink, MoreHorizontal,
} from "lucide-react";
import {
  useGetUser, getGetUserQueryKey,
  useGetUserPortfolio, getGetUserPortfolioQueryKey,
  useCreatePortfolioItem, useDeletePortfolioItem, useUpdatePortfolioItem,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";

type ProfileTab = "work" | "credits" | "about";

// Curated dark cinematic placeholder images keyed by index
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
  isFeatured: boolean;
  viewCount: number;
  likeCount: number;
  createdAt: string;
  project?: { id: number; title: string; releaseYear: number | null; studio: string | null } | null;
};

// ── Before/After slider ──
function BeforeAfterSlider({ beforeUrl, afterUrl, title }: { beforeUrl: string; afterUrl: string; title: string }) {
  const [pos, setPos] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);

  function handleMouseMove(e: React.MouseEvent) {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(0, Math.min(100, pct)));
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video overflow-hidden cursor-col-resize rounded-lg select-none"
      onMouseMove={handleMouseMove}
    >
      <img src={afterUrl} alt="After" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={beforeUrl} alt="Before" className="w-full h-full object-cover" />
      </div>
      <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg" style={{ left: `${pos}%` }}>
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center">
          <ChevronLeft className="w-3 h-3 text-black" />
          <ChevronRight className="w-3 h-3 text-black" />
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
            <h3 className="text-white font-semibold">{item.title}</h3>
            {item.project && (
              <p className="text-white/40 text-xs mt-0.5">{item.project.title}</p>
            )}
          </div>
          <button onClick={onClose} className="text-white/50 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {item.type === "breakdown" && item.beforeUrl && item.afterUrl ? (
          <BeforeAfterSlider beforeUrl={item.beforeUrl} afterUrl={item.afterUrl} title={item.title} />
        ) : (
          <img
            src={imageUrl}
            alt={item.title}
            className="w-full rounded-lg object-contain max-h-[70vh]"
          />
        )}

        {item.description && (
          <p className="text-white/60 text-sm mt-4 leading-relaxed">{item.description}</p>
        )}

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

// ── Add Work Modal ──
function AddWorkModal({
  onClose,
  onSave,
  projects,
}: {
  onClose: () => void;
  onSave: (data: any) => void;
  projects: { id: number; title: string }[];
}) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "image" as "image" | "video" | "breakdown" | "personal",
    mediaUrl: "",
    beforeUrl: "",
    afterUrl: "",
    projectId: "",
    tags: "",
    isFeatured: false,
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave({
      title: form.title,
      description: form.description || undefined,
      type: form.type,
      mediaUrl: form.mediaUrl || undefined,
      beforeUrl: form.beforeUrl || undefined,
      afterUrl: form.afterUrl || undefined,
      projectId: form.projectId ? parseInt(form.projectId) : undefined,
      tags: form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
      isFeatured: form.isFeatured,
    });
  }

  const inputCls = "w-full bg-zinc-900 border border-border rounded px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/60 transition-colors";
  const labelCls = "block text-xs text-muted-foreground mb-1";

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h3 className="font-semibold text-foreground">Add Portfolio Work</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className={labelCls}>Title *</label>
            <input className={inputCls} placeholder="e.g. Roz Hero Character Model" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>Type</label>
            <div className="grid grid-cols-4 gap-2">
              {(["image", "video", "breakdown", "personal"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm({ ...form, type: t })}
                  className={`text-xs py-2 px-1 rounded border transition-colors capitalize ${
                    form.type === t ? "bg-primary/20 border-primary text-primary" : "border-border text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className={labelCls}>
              {form.type === "breakdown" ? "After Image URL" : "Media URL (image or video)"}
            </label>
            <input className={inputCls} placeholder="https://..." value={form.mediaUrl} onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })} />
          </div>
          {form.type === "breakdown" && (
            <>
              <div>
                <label className={labelCls}>Before Image URL</label>
                <input className={inputCls} placeholder="https://..." value={form.beforeUrl} onChange={(e) => setForm({ ...form, beforeUrl: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>After Image URL</label>
                <input className={inputCls} placeholder="https://..." value={form.afterUrl} onChange={(e) => setForm({ ...form, afterUrl: e.target.value })} />
              </div>
            </>
          )}
          <div>
            <label className={labelCls}>Linked Project (optional)</label>
            <select className={inputCls} value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
              <option value="">— Personal / No project —</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <textarea className={inputCls} rows={3} placeholder="Process notes, software used, context..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Tags (comma-separated)</label>
            <input className={inputCls} placeholder="ZBrush, Substance, Character, Creature" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="accent-primary" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
            <span className="text-sm text-muted-foreground">Pin as Featured Work</span>
          </label>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="flex-1 border border-border text-muted-foreground rounded py-2 text-sm hover:border-foreground hover:text-foreground transition-colors">Cancel</button>
            <button type="submit" className="flex-1 bg-primary text-primary-foreground rounded py-2 text-sm font-medium hover:opacity-90 transition-opacity">Save Work</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Portfolio Card ──
function PortfolioCard({
  item,
  onClick,
  isOwn,
  onDelete,
}: {
  item: PortfolioItemData;
  onClick: () => void;
  isOwn: boolean;
  onDelete: (id: number) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const imageUrl = item.mediaUrl || getPlaceholder(item.id);

  const typeIcon = {
    image: <ImageIcon className="w-3 h-3" />,
    video: <Video className="w-3 h-3" />,
    breakdown: <Layers className="w-3 h-3" />,
    personal: <Sparkles className="w-3 h-3" />,
  }[item.type] ?? <ImageIcon className="w-3 h-3" />;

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
            src={imageUrl}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(e) => { (e.target as HTMLImageElement).src = getPlaceholder(item.id + 1); }}
          />
        )}

        {/* Hover overlay */}
        <div className={`absolute inset-0 bg-black/60 flex flex-col justify-end p-3 transition-opacity ${hovered ? "opacity-100" : "opacity-0"}`}>
          <p className="text-white font-semibold text-sm truncate">{item.title}</p>
          {item.project && (
            <p className="text-white/50 text-xs truncate">{item.project.title}</p>
          )}
          <div className="flex items-center gap-3 mt-2 text-white/60 text-xs">
            <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{item.viewCount.toLocaleString()}</span>
            <span className="flex items-center gap-1"><Heart className="w-3 h-3" />{item.likeCount.toLocaleString()}</span>
          </div>
        </div>

        {/* Badges */}
        {item.isFeatured && (
          <span className="absolute top-2 left-2 text-[9px] bg-primary/90 text-black px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">Featured</span>
        )}
        <span className="absolute top-2 right-2 bg-black/60 text-white/70 text-[9px] px-1.5 py-0.5 rounded flex items-center gap-0.5">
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

      {/* Tags */}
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
  const { user: me } = useAuth();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<ProfileTab>("work");
  const [lightboxItem, setLightboxItem] = useState<PortfolioItemData | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const { data: user, isLoading } = useGetUser(userId, {
    query: { enabled: !!userId, queryKey: getGetUserQueryKey(userId) },
  });
  const { data: portfolio = [] } = useGetUserPortfolio(userId, {
    query: { enabled: !!userId, queryKey: getGetUserPortfolioQueryKey(userId) },
  });

  const createItem = useCreatePortfolioItem();
  const deleteItem = useDeletePortfolioItem();

  const isOwn = me?.id === userId;
  const skills: string[] = (user as any)?.skills ?? [];
  const availability: string | null = (user as any)?.availability ?? null;

  // Grab project list for the add modal - extract from user credits
  const projects = [...new Map(
    (user?.credits ?? []).map((c) => [c.project.id, { id: c.project.id, title: c.project.title }])
  ).values()];

  async function handleAddWork(data: any) {
    await createItem.mutateAsync(data);
    queryClient.invalidateQueries({ queryKey: getGetUserPortfolioQueryKey(userId) });
    setShowAddModal(false);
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
  const featuredItems = portfolio.filter((p) => p.isFeatured);
  const gridItems = portfolio.filter((p) => !p.isFeatured);

  return (
    <div className="min-h-screen bg-background pt-14">
      {lightboxItem && <Lightbox item={lightboxItem} onClose={() => setLightboxItem(null)} />}
      {showAddModal && <AddWorkModal onClose={() => setShowAddModal(false)} onSave={handleAddWork} projects={projects} />}

      {/* ── Profile header ── */}
      <div className="border-b border-border bg-card">
        <div className="max-w-6xl mx-auto">
          {/* Cover */}
          <div className="h-40 bg-gradient-to-br from-zinc-800 via-zinc-900 to-black relative overflow-hidden">
            <div className="absolute inset-0 opacity-10"
              style={{ backgroundImage: "repeating-linear-gradient(45deg,#fff 0,#fff 1px,transparent 0,transparent 50%)", backgroundSize: "8px 8px" }} />
          </div>

          {/* Avatar + header info */}
          <div className="px-6 pb-5 -mt-12 flex items-end justify-between gap-4 flex-wrap">
            <div className="flex items-end gap-4">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-primary/20 border-4 border-card flex items-center justify-center text-3xl font-bold text-primary">
                  {user.name.charAt(0)}
                </div>
                {availability === "available" && (
                  <span className="absolute bottom-1 right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-card" />
                )}
              </div>
              <div className="mb-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-bold text-foreground" data-testid="text-username">{user.name}</h1>
                  {user.isVerified && <CheckCircle className="w-4 h-4 text-primary" />}
                  {availability === "available" && (
                    <span className="text-[10px] bg-green-500/10 text-green-400 border border-green-500/20 px-2 py-0.5 rounded-full">
                      Available for work
                    </span>
                  )}
                </div>
                {user.specialty && <p className="text-sm text-primary mt-0.5" data-testid="text-specialty">{user.specialty}</p>}
                {user.location && (
                  <p className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                    <MapPin className="w-3 h-3" /> {user.location}
                  </p>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2 mb-1">
              {user.websiteUrl && (
                <a href={user.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors p-2 border border-border rounded hover:border-foreground">
                  <Globe className="w-4 h-4" />
                </a>
              )}
              {user.linkedinUrl && (
                <a href={user.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors p-2 border border-border rounded hover:border-foreground">
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
              {isOwn ? (
                <button
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-1.5 bg-primary text-primary-foreground text-sm px-4 py-2 rounded font-medium hover:opacity-90 transition-opacity"
                  data-testid="button-add-work"
                >
                  <Plus className="w-4 h-4" /> Add Work
                </button>
              ) : (
                <button className="flex items-center gap-1.5 border border-primary text-primary text-sm px-4 py-2 rounded font-medium hover:bg-primary/10 transition-colors">
                  Connect
                </button>
              )}
            </div>
          </div>

          {/* Stats row */}
          <div className="px-6 pb-4 flex items-center gap-8">
            <div className="text-center">
              <p className="text-lg font-bold text-foreground" data-testid="text-credit-count">{user.creditCount}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Credits</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-foreground">{portfolio.length}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Works</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-foreground">—</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Followers</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-foreground">—</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Following</p>
            </div>
          </div>

          {/* Tab bar */}
          <div className="flex border-t border-border px-6">
            {(["work", "credits", "about"] as ProfileTab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`py-3 px-4 text-sm font-semibold capitalize tracking-wide relative transition-colors ${
                  tab === t ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t}
                {t === "work" && portfolio.length > 0 && (
                  <span className="ml-1.5 text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full">{portfolio.length}</span>
                )}
                {tab === t && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Tab content ── */}
      <div className="max-w-6xl mx-auto px-6 py-8">

        {/* WORK TAB */}
        {tab === "work" && (
          <>
            {portfolio.length === 0 ? (
              <div className="border border-dashed border-border rounded-xl p-16 text-center">
                <ImageIcon className="w-10 h-10 text-muted-foreground/30 mx-auto mb-4" />
                <p className="text-foreground/60 font-medium mb-1">No portfolio works yet</p>
                <p className="text-sm text-muted-foreground mb-4">
                  {isOwn ? "Showcase your VFX art, character models, breakdowns, and more." : "This artist hasn't added portfolio works yet."}
                </p>
                {isOwn && (
                  <button onClick={() => setShowAddModal(true)} className="bg-primary text-primary-foreground text-sm px-5 py-2 rounded font-medium hover:opacity-90 transition-opacity">
                    Add Your First Work
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Featured items — full width */}
                {featuredItems.map((item) => (
                  <div key={item.id} className="mb-6 rounded-xl overflow-hidden border border-primary/20 bg-zinc-900 cursor-pointer group relative"
                    onClick={() => setLightboxItem(item as PortfolioItemData)}>
                    <div className="relative aspect-[21/9] overflow-hidden">
                      {item.type === "breakdown" && item.beforeUrl && item.afterUrl ? (
                        <BeforeAfterSlider beforeUrl={item.beforeUrl} afterUrl={item.afterUrl} title={item.title} />
                      ) : (
                        <img
                          src={item.mediaUrl || getPlaceholder(item.id)}
                          alt={item.title}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          onError={(e) => { (e.target as HTMLImageElement).src = getPlaceholder(item.id + 1); }}
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                      <div className="absolute bottom-0 left-0 right-0 p-6">
                        <span className="text-[10px] bg-primary text-black px-2 py-0.5 rounded font-bold uppercase tracking-wider mb-2 inline-block">Featured</span>
                        <h3 className="text-white text-xl font-bold">{item.title}</h3>
                        {item.project && <p className="text-white/50 text-sm mt-1">{item.project.title}{item.project.releaseYear ? ` (${item.project.releaseYear})` : ""}</p>}
                        {item.description && <p className="text-white/60 text-sm mt-1 line-clamp-2">{item.description}</p>}
                        <div className="flex items-center gap-4 mt-3 text-white/50 text-xs">
                          {item.tags.map((t) => <span key={t} className="border border-white/20 px-2 py-0.5 rounded-full">{t}</span>)}
                          <span className="ml-auto flex items-center gap-1"><Eye className="w-3 h-3" />{item.viewCount.toLocaleString()}</span>
                          <span className="flex items-center gap-1"><Heart className="w-3 h-3" />{item.likeCount.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Grid items */}
                {gridItems.length > 0 && (
                  <>
                    {featuredItems.length > 0 && (
                      <h2 className="text-xs text-muted-foreground uppercase tracking-widest font-semibold mb-4">All Works</h2>
                    )}
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      {gridItems.map((item) => (
                        <PortfolioCard
                          key={item.id}
                          item={item as PortfolioItemData}
                          onClick={() => setLightboxItem(item as PortfolioItemData)}
                          isOwn={isOwn}
                          onDelete={handleDelete}
                        />
                      ))}
                      {isOwn && (
                        <button
                          onClick={() => setShowAddModal(true)}
                          className="aspect-[4/3] rounded-lg border-2 border-dashed border-border hover:border-primary/50 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary transition-colors"
                        >
                          <Plus className="w-6 h-6" />
                          <span className="text-xs">Add Work</span>
                        </button>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}

        {/* CREDITS TAB */}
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

        {/* ABOUT TAB */}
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
                    <Globe className="w-4 h-4" /> {user.websiteUrl}
                    <ExternalLink className="w-3 h-3 opacity-50" />
                  </a>
                )}
                {user.linkedinUrl && (
                  <a href={user.linkedinUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                    <Linkedin className="w-4 h-4" /> LinkedIn
                    <ExternalLink className="w-3 h-3 opacity-50" />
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
    </div>
  );
}

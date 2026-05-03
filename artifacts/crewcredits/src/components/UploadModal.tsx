import { useState, useRef, useCallback, useEffect } from "react";
import {
  Upload, X, ChevronRight, Check, Search, Plus, Star,
  Film, Image as ImageIcon, Video, Layers, Sparkles,
  ArrowLeft, Loader2, Tag,
} from "lucide-react";
import { useListProjects, useSuggestTags, useGetProjectCharacters, getGetProjectCharactersQueryKey } from "@workspace/api-client-react";
import { useDebounce } from "@/hooks/useDebounce";

const CATEGORIES = [
  "VFX", "Modeling", "Animation", "Design", "Lighting",
  "Compositing", "Rigging", "FX", "Concept", "Texture",
  "Lookdev", "Pipeline", "Personal",
];

const ITEM_TYPES = [
  { value: "image", label: "Image", icon: ImageIcon },
  { value: "video", label: "Video", icon: Video },
  { value: "breakdown", label: "Breakdown", icon: Layers },
  { value: "personal", label: "Personal", icon: Sparkles },
] as const;

type ItemType = "image" | "video" | "breakdown" | "personal";

interface Collaborator { name: string; role: string }

interface FileItem {
  id: string;
  file: File;
  previewUrl: string;
  title: string;
  type: ItemType;
  category: string;
  projectId: number | null;
  projectTitle: string;
  characterId: number | null;
  tags: string[];
  description: string;
  sceneName: string;
  shotCode: string;
  filmMinute: string;
  sequenceName: string;
  collaborators: Collaborator[];
  isFeatured: boolean;
  uploadedUrl: string | null;
  uploading: boolean;
  error: string | null;
}

interface Props {
  onClose: () => void;
  onComplete: (count: number) => void;
  authToken: string;
  initialProjectId?: number | null;
  initialProjectTitle?: string;
  initialCharacterId?: number | null;
}

// ── Tag input with autocomplete ──
function TagInput({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const q = useDebounce(input, 200);
  const { data: suggestions = [] } = useSuggestTags({ q: q || "" });

  function addTag(name: string) {
    const trimmed = name.trim();
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed]);
    }
    setInput("");
    setOpen(false);
  }

  function removeTag(t: string) {
    onChange(tags.filter((x) => x !== t));
  }

  return (
    <div className="relative">
      <div className="flex flex-wrap gap-1 p-1.5 bg-zinc-900 border border-border rounded min-h-[34px]">
        {tags.map((t) => (
          <span key={t} className="flex items-center gap-0.5 text-[10px] bg-primary/15 text-primary border border-primary/20 px-1.5 py-0.5 rounded">
            {t}
            <button onClick={() => removeTag(t)} className="hover:text-white ml-0.5">
              <X className="w-2.5 h-2.5" />
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={(e) => { setInput(e.target.value); setOpen(true); }}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === ",") && input.trim()) {
              e.preventDefault();
              addTag(input);
            }
            if (e.key === "Backspace" && !input && tags.length > 0) {
              onChange(tags.slice(0, -1));
            }
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={tags.length === 0 ? "Add tags…" : ""}
          className="flex-1 min-w-[60px] bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground/50"
        />
      </div>
      {open && (input || suggestions.length > 0) && (
        <div className="absolute top-full left-0 right-0 mt-0.5 bg-card border border-border rounded shadow-lg z-20 max-h-32 overflow-y-auto">
          {suggestions
            .filter((s) => !tags.includes(s.name))
            .map((s) => (
              <button
                key={s.id}
                className="flex items-center justify-between w-full px-2 py-1.5 text-xs hover:bg-muted text-left"
                onMouseDown={() => addTag(s.name)}
              >
                <span className="text-foreground">{s.name}</span>
                {s.category && <span className="text-muted-foreground/60">{s.category}</span>}
              </button>
            ))}
          {input.trim() && !suggestions.find((s) => s.name.toLowerCase() === input.trim().toLowerCase()) && (
            <button
              className="flex items-center gap-1.5 w-full px-2 py-1.5 text-xs text-primary hover:bg-muted"
              onMouseDown={() => addTag(input)}
            >
              <Plus className="w-3 h-3" /> Add "{input.trim()}"
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Project + Character search ──
function ProjectPicker({ projectId, projectTitle, onSelect }: {
  projectId: number | null;
  projectTitle: string;
  onSelect: (id: number | null, title: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(projectTitle);
  const { data: projects = [] } = useListProjects({ q: "" });
  const filtered = projects.filter((p) =>
    p.title.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="relative">
      <div className="flex items-center gap-1.5 bg-zinc-900 border border-border rounded px-2 py-1.5">
        <Film className="w-3 h-3 text-muted-foreground shrink-0" />
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => { setOpen(true); }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Link to a project…"
          className="flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground/50"
        />
        {projectId && (
          <button onClick={() => { onSelect(null, ""); setQ(""); }} className="text-muted-foreground hover:text-foreground">
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
      {open && (
        <div className="absolute top-full left-0 right-0 mt-0.5 bg-card border border-border rounded shadow-lg z-20 max-h-32 overflow-y-auto">
          <button className="w-full px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted text-left italic"
            onMouseDown={() => { onSelect(null, ""); setQ(""); setOpen(false); }}>
            — No project —
          </button>
          {filtered.map((p) => (
            <button key={p.id} className="w-full px-2 py-1.5 text-xs hover:bg-muted text-left flex items-center justify-between"
              onMouseDown={() => { onSelect(p.id, p.title); setQ(p.title); setOpen(false); }}>
              <span className="text-foreground">{p.title}</span>
              {p.releaseYear && <span className="text-muted-foreground/60">{p.releaseYear}</span>}
            </button>
          ))}
          {filtered.length === 0 && <p className="px-2 py-2 text-xs text-muted-foreground">No projects found</p>}
        </div>
      )}
    </div>
  );
}

function CharacterPicker({ projectId, characterId, onSelect }: {
  projectId: number | null;
  characterId: number | null;
  onSelect: (id: number | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const { data: chars = [] } = useGetProjectCharacters(
    projectId ?? 0,
    { query: { enabled: !!projectId, queryKey: getGetProjectCharactersQueryKey(projectId ?? 0) } }
  );
  const filtered = chars.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
  const selected = chars.find((c) => c.id === characterId);

  if (!projectId) return null;

  return (
    <div className="relative">
      <div className="flex items-center gap-1.5 bg-zinc-900 border border-border rounded px-2 py-1.5">
        <Star className="w-3 h-3 text-muted-foreground shrink-0" />
        <input
          value={selected ? selected.name : q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); if (characterId) onSelect(null); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Link to a character…"
          className="flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground/50"
        />
        {characterId && (
          <button onClick={() => { onSelect(null); setQ(""); }} className="text-muted-foreground hover:text-foreground">
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
      {open && (
        <div className="absolute top-full left-0 right-0 mt-0.5 bg-card border border-border rounded shadow-lg z-20 max-h-32 overflow-y-auto">
          <button className="w-full px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted text-left italic"
            onMouseDown={() => { onSelect(null); setQ(""); setOpen(false); }}>
            — No character —
          </button>
          {filtered.map((c) => (
            <button key={c.id} className="w-full px-2 py-1.5 text-xs hover:bg-muted text-left flex items-center justify-between"
              onMouseDown={() => { onSelect(c.id); setQ(""); setOpen(false); }}>
              <span className="text-foreground">{c.name}</span>
              {c.species && <span className="text-muted-foreground/60 text-[10px]">{c.species}</span>}
            </button>
          ))}
          {filtered.length === 0 && chars.length === 0 && (
            <p className="px-2 py-2 text-xs text-muted-foreground">No characters for this project yet</p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Collaborators input ──
function CollaboratorsInput({
  collaborators,
  onChange,
}: {
  collaborators: Collaborator[];
  onChange: (c: Collaborator[]) => void;
}) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const cls = "bg-zinc-900 border border-border rounded px-2 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-primary/50 transition-colors";

  function add() {
    if (!name.trim() || !role.trim()) return;
    onChange([...collaborators, { name: name.trim(), role: role.trim() }]);
    setName("");
    setRole("");
  }

  return (
    <div className="space-y-1.5">
      <p className="text-[9px] text-muted-foreground/50 uppercase tracking-wider">Collaborators</p>
      {collaborators.length > 0 && (
        <div className="space-y-1">
          {collaborators.map((c, i) => (
            <div key={i} className="flex items-center gap-1.5 bg-zinc-900 rounded px-2 py-1 text-[10px]">
              <span className="text-foreground truncate">{c.name}</span>
              <span className="text-muted-foreground">—</span>
              <span className="text-primary/80 flex-1 truncate">{c.role}</span>
              <button
                type="button"
                onClick={() => onChange(collaborators.filter((_, j) => j !== i))}
                className="text-muted-foreground hover:text-foreground shrink-0 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-1">
        <input
          className={`${cls} flex-1 min-w-0`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
        />
        <input
          className={`${cls} flex-1 min-w-0`}
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="Role"
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
        />
        <button
          type="button"
          onClick={add}
          disabled={!name.trim() || !role.trim()}
          className="px-1.5 border border-border rounded text-muted-foreground hover:text-foreground hover:border-primary/50 disabled:opacity-40 transition-colors shrink-0"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

// ── Single item metadata card ──
function ItemCard({ item, onChange, index, total }: {
  item: FileItem;
  onChange: (patch: Partial<FileItem>) => void;
  index: number;
  total: number;
}) {
  const inputCls = "w-full bg-zinc-900 border border-border rounded px-2 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-primary/50 transition-colors";

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col w-72 shrink-0">
      {/* Image preview */}
      <div className="relative aspect-video bg-zinc-900 overflow-hidden">
        <img src={item.previewUrl} alt={item.title} className="w-full h-full object-cover" />
        <div className="absolute top-2 left-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
          {index + 1} / {total}
        </div>
        {item.uploading && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          </div>
        )}
        {item.uploadedUrl && (
          <div className="absolute top-2 right-2 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
            <Check className="w-3 h-3 text-white" />
          </div>
        )}
        {item.error && (
          <div className="absolute bottom-0 left-0 right-0 bg-red-900/80 text-red-200 text-[10px] px-2 py-1">
            {item.error}
          </div>
        )}
      </div>

      {/* Metadata */}
      <div className="p-3 space-y-2 flex-1 overflow-y-auto">
        {/* Title */}
        <input
          className={inputCls}
          value={item.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="Title"
        />

        {/* Type */}
        <div className="grid grid-cols-4 gap-1">
          {ITEM_TYPES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => onChange({ type: value })}
              className={`flex flex-col items-center gap-0.5 py-1.5 rounded text-[9px] border transition-colors ${
                item.type === value
                  ? "bg-primary/15 border-primary/50 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/30"
              }`}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>

        {/* Category */}
        <div className="flex flex-wrap gap-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => onChange({ category: item.category === cat ? "" : cat })}
              className={`text-[9px] px-1.5 py-0.5 rounded border transition-colors ${
                item.category === cat
                  ? "bg-primary/15 border-primary/50 text-primary"
                  : "border-border text-muted-foreground/60 hover:border-primary/30 hover:text-muted-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Project */}
        <ProjectPicker
          projectId={item.projectId}
          projectTitle={item.projectTitle}
          onSelect={(id, title) => onChange({ projectId: id, projectTitle: title, characterId: null })}
        />

        {/* Character (only when project selected) */}
        {item.projectId && (
          <CharacterPicker
            projectId={item.projectId}
            characterId={item.characterId}
            onSelect={(id) => onChange({ characterId: id })}
          />
        )}

        {/* Production Details (only when project selected) */}
        {item.projectId && (
          <div className="space-y-1.5">
            <p className="text-[9px] text-muted-foreground/50 uppercase tracking-wider">Production Details</p>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                className={inputCls}
                value={item.sceneName}
                onChange={(e) => onChange({ sceneName: e.target.value })}
                placeholder="Scene name"
              />
              <input
                className={inputCls}
                value={item.shotCode}
                onChange={(e) => onChange({ shotCode: e.target.value })}
                placeholder="Shot code"
              />
              <input
                className={inputCls}
                value={item.sequenceName}
                onChange={(e) => onChange({ sequenceName: e.target.value })}
                placeholder="Sequence"
              />
              <input
                className={inputCls}
                type="number"
                min={0}
                value={item.filmMinute}
                onChange={(e) => onChange({ filmMinute: e.target.value })}
                placeholder="Film minute"
              />
            </div>
          </div>
        )}

        {/* Collaborators */}
        <CollaboratorsInput
          collaborators={item.collaborators}
          onChange={(collaborators) => onChange({ collaborators })}
        />

        {/* Tags */}
        <TagInput tags={item.tags} onChange={(tags) => onChange({ tags })} />

        {/* Description */}
        <textarea
          className={`${inputCls} resize-none`}
          rows={2}
          value={item.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Process notes, tools used…"
        />

        {/* Featured */}
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            className="accent-primary"
            checked={item.isFeatured}
            onChange={(e) => onChange({ isFeatured: e.target.checked })}
          />
          <span className="text-[10px] text-muted-foreground">Pin as Featured Work</span>
        </label>
      </div>
    </div>
  );
}

// ── Drop zone (Step 1) ──
function DropZone({ onFiles }: { onFiles: (files: File[]) => void }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files).filter((f) =>
      f.type.startsWith("image/") || f.type.startsWith("video/")
    );
    if (files.length > 0) onFiles(files);
  }, [onFiles]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) onFiles(files);
    e.target.value = "";
  };

  return (
    <div
      className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all cursor-pointer select-none min-h-56 ${
        dragging
          ? "border-primary bg-primary/5 scale-[1.01]"
          : "border-border hover:border-primary/40 hover:bg-muted/30"
      }`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*,video/*"
        className="hidden"
        onChange={handleChange}
      />
      <div className="flex flex-col items-center gap-3 p-8 text-center pointer-events-none">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${dragging ? "bg-primary/20" : "bg-muted"}`}>
          <Upload className={`w-7 h-7 transition-colors ${dragging ? "text-primary" : "text-muted-foreground"}`} />
        </div>
        <div>
          <p className="text-foreground font-semibold">Drop files here</p>
          <p className="text-sm text-muted-foreground mt-0.5">Images & videos · Multiple files at once</p>
          <p className="text-xs text-muted-foreground/50 mt-2">JPG, PNG, WebP, GIF, MP4, WebM · up to 20 MB each</p>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <div className="h-px w-12 bg-border" />
          <span className="text-xs text-muted-foreground">or</span>
          <div className="h-px w-12 bg-border" />
        </div>
        <span className="text-xs text-primary border border-primary/30 rounded px-3 py-1.5 pointer-events-auto hover:bg-primary/10 transition-colors">
          Browse files
        </span>
      </div>
    </div>
  );
}

// ── Main export ──
export default function UploadModal({ onClose, onComplete, authToken, initialProjectId, initialProjectTitle, initialCharacterId }: Props) {
  const [step, setStep] = useState<"drop" | "tag">("drop");
  const [items, setItems] = useState<FileItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(0);

  function makeId() {
    return Math.random().toString(36).slice(2);
  }

  function addFiles(files: File[]) {
    const newItems: FileItem[] = files.map((f) => ({
      id: makeId(),
      file: f,
      previewUrl: URL.createObjectURL(f),
      title: f.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
      type: f.type.startsWith("video/") ? "video" : "image",
      category: "",
      projectId: initialProjectId ?? null,
      projectTitle: initialProjectTitle ?? "",
      characterId: initialCharacterId ?? null,
      tags: [],
      description: "",
      sceneName: "",
      shotCode: "",
      filmMinute: "",
      sequenceName: "",
      collaborators: [],
      isFeatured: false,
      uploadedUrl: null,
      uploading: false,
      error: null,
    }));
    setItems((prev) => [...prev, ...newItems]);
  }

  function removeItem(id: string) {
    setItems((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  }

  function patchItem(id: string, patch: Partial<FileItem>) {
    setItems((prev) => prev.map((i) => i.id === id ? { ...i, ...patch } : i));
  }

  async function uploadFile(item: FileItem): Promise<string | null> {
    const fd = new FormData();
    fd.append("file", item.file);
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${authToken}` },
        body: fd,
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.urls?.[0] ?? null;
    } catch {
      return null;
    }
  }

  async function handleUploadAll() {
    setSubmitting(true);
    let count = 0;

    for (const item of items) {
      patchItem(item.id, { uploading: true, error: null });

      let mediaUrl: string | null = null;

      // Try to upload the actual file
      const uploaded = await uploadFile(item);
      if (uploaded) {
        mediaUrl = uploaded;
      } else {
        // Fallback: use a placeholder if upload fails
        patchItem(item.id, { uploading: false, error: "Upload failed, using placeholder" });
      }

      patchItem(item.id, { uploading: false, uploadedUrl: mediaUrl });

      // Create portfolio item via API
      try {
        const body: Record<string, unknown> = {
          title: item.title || item.file.name,
          type: item.type,
          category: item.category || undefined,
          mediaUrl: mediaUrl ?? undefined,
          projectId: item.projectId ?? undefined,
          characterId: item.characterId ?? undefined,
          tags: item.tags,
          description: item.description || undefined,
          sceneName: item.sceneName || undefined,
          shotCode: item.shotCode || undefined,
          filmMinute: item.filmMinute ? parseInt(item.filmMinute, 10) : undefined,
          sequenceName: item.sequenceName || undefined,
          isFeatured: item.isFeatured,
        };

        const res = await fetch("/api/portfolio", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(body),
        });

        if (res.ok) {
          const created = await res.json();
          count++;
          setDone(count);
          patchItem(item.id, { uploadedUrl: mediaUrl ?? "saved" });
          for (const c of item.collaborators) {
            await fetch(`/api/portfolio/${created.id}/collaborators`, {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
              body: JSON.stringify({ collaboratorName: c.name, collaboratorRole: c.role }),
            }).catch(() => {});
          }
        } else {
          patchItem(item.id, { error: "Failed to save" });
        }
      } catch {
        patchItem(item.id, { error: "Network error" });
      }
    }

    setSubmitting(false);
    onComplete(count);
  }

  const allDone = items.length > 0 && items.every((i) => i.uploadedUrl);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
      <div
        className={`bg-[#111] border border-border rounded-2xl flex flex-col overflow-hidden transition-all ${
          step === "tag" ? "w-full max-w-[95vw] h-[90vh]" : "w-full max-w-lg"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            {step === "tag" && (
              <button onClick={() => setStep("drop")} className="text-muted-foreground hover:text-foreground transition-colors">
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-semibold text-foreground">
              {step === "drop" ? "Upload Portfolio Works" : `Tag Your Works (${items.length} file${items.length !== 1 ? "s" : ""})`}
            </h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Drop zone */}
        {step === "drop" && (
          <div className="p-5 flex flex-col gap-4">
            <DropZone onFiles={addFiles} />

            {items.length > 0 && (
              <div>
                <p className="text-xs text-muted-foreground mb-2">{items.length} file{items.length !== 1 ? "s" : ""} selected</p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {items.map((item) => (
                    <div key={item.id} className="relative shrink-0 w-16 h-16 rounded-lg overflow-hidden border border-border group">
                      <img src={item.previewUrl} alt={item.title} className="w-full h-full object-cover" />
                      <button
                        onClick={(e) => { e.stopPropagation(); removeItem(item.id); }}
                        className="absolute top-0.5 right-0.5 w-4 h-4 bg-black/70 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-2.5 h-2.5 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button onClick={onClose} className="flex-1 border border-border text-muted-foreground rounded-lg py-2.5 text-sm hover:border-foreground hover:text-foreground transition-colors">
                Cancel
              </button>
              <button
                onClick={() => setStep("tag")}
                disabled={items.length === 0}
                className="flex-1 bg-primary text-primary-foreground rounded-lg py-2.5 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 flex items-center justify-center gap-1.5"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Metadata grid */}
        {step === "tag" && (
          <>
            {/* Scrollable horizontal grid */}
            <div className="flex-1 overflow-x-auto overflow-y-hidden p-5">
              <div className="flex gap-4 h-full" style={{ width: "max-content" }}>
                {items.map((item, idx) => (
                  <div key={item.id} className="relative h-full overflow-y-auto">
                    <ItemCard
                      item={item}
                      onChange={(patch) => patchItem(item.id, patch)}
                      index={idx}
                      total={items.length}
                    />
                    <button
                      onClick={() => removeItem(item.id)}
                      className="absolute top-2 right-2 w-5 h-5 bg-black/70 rounded-full flex items-center justify-center hover:bg-red-900/80 transition-colors z-10"
                    >
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-border shrink-0 flex items-center gap-3">
              <div className="flex-1 text-sm text-muted-foreground">
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    Uploading {done} / {items.length}…
                  </span>
                ) : allDone ? (
                  <span className="text-green-400 flex items-center gap-1.5">
                    <Check className="w-4 h-4" /> {done} work{done !== 1 ? "s" : ""} saved!
                  </span>
                ) : (
                  <span>Fill in tags, then upload all at once.</span>
                )}
              </div>
              <button
                onClick={onClose}
                className="border border-border text-muted-foreground rounded-lg px-4 py-2 text-sm hover:border-foreground hover:text-foreground transition-colors"
              >
                {allDone ? "Close" : "Cancel"}
              </button>
              {!allDone && (
                <button
                  onClick={handleUploadAll}
                  disabled={submitting || items.length === 0}
                  className="bg-primary text-primary-foreground rounded-lg px-5 py-2 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 flex items-center gap-1.5"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  Upload {items.length} Work{items.length !== 1 ? "s" : ""}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

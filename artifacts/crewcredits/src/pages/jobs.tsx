import { Briefcase, MapPin, Clock, Star } from "lucide-react";

const MOCK_JOBS = [
  { id: 1, title: "Senior VFX Artist", studio: "ILM", location: "San Francisco, CA", type: "Full-time", posted: "2d ago", skills: ["Houdini", "Nuke", "Python"] },
  { id: 2, title: "Character Modeler", studio: "Weta FX", location: "Wellington, NZ", type: "Contract", posted: "3d ago", skills: ["ZBrush", "Maya", "Substance"] },
  { id: 3, title: "Lighting TD", studio: "DNEG", location: "London, UK", type: "Full-time", posted: "1w ago", skills: ["Arnold", "Katana", "Python"] },
  { id: 4, title: "Compositing Supervisor", studio: "Framestore", location: "Remote", type: "Contract", posted: "5d ago", skills: ["Nuke", "Fusion", "After Effects"] },
  { id: 5, title: "Pipeline TD", studio: "Sony Imageworks", location: "Los Angeles, CA", type: "Full-time", posted: "1d ago", skills: ["Python", "C++", "USD"] },
  { id: 6, title: "FX TD", studio: "Animal Logic", location: "Sydney, AU", type: "Full-time", posted: "2w ago", skills: ["Houdini", "Mantra", "Python"] },
];

export default function JobsPage() {
  return (
    <div className="min-h-screen bg-background pt-14">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-foreground">Industry Jobs</h1>
          <p className="text-sm text-muted-foreground mt-1">VFX, Animation & Film opportunities curated for CrewCredits artists</p>
        </div>

        <div className="flex gap-2 mb-6 flex-wrap">
          {["All", "VFX", "Animation", "Lighting", "Modeling", "Pipeline", "Compositing"].map((f) => (
            <button
              key={f}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                f === "All" ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="grid gap-3">
          {MOCK_JOBS.map((job) => (
            <div key={job.id} className="border border-border rounded-lg bg-card p-4 hover:border-primary/30 transition-colors cursor-pointer group">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                    <Briefcase className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{job.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{job.studio}</p>
                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="w-3 h-3" /> {job.location}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" /> {job.posted}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                        job.type === "Full-time" ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                      }`}>
                        {job.type}
                      </span>
                    </div>
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {job.skills.map((s) => (
                        <span key={s} className="text-[10px] px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">{s}</span>
                      ))}
                    </div>
                  </div>
                </div>
                <button className="text-xs border border-primary/50 text-primary px-3 py-1.5 rounded hover:bg-primary/10 transition-colors shrink-0">
                  Apply
                </button>
              </div>
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-8">
          More jobs coming soon. <span className="text-primary cursor-pointer hover:underline">Get notified</span> when new roles match your skills.
        </p>
      </div>
    </div>
  );
}

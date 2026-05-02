import { useParams, Link } from "wouter";
import { CheckCircle, MapPin, Globe, Linkedin, Mail, Film } from "lucide-react";
import { useGetUser, getGetUserQueryKey } from "@workspace/api-client-react";

const DEPT_COLORS: Record<string, string> = {
  Animation: "text-blue-400",
  VFX: "text-purple-400",
  "Visual Effects": "text-purple-400",
  Lighting: "text-yellow-400",
  Modeling: "text-green-400",
  Rigging: "text-orange-400",
  Rendering: "text-pink-400",
};

function getDeptColor(dept: string) {
  return DEPT_COLORS[dept] ?? "text-primary";
}

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const userId = parseInt(id ?? "0");

  const { data: user, isLoading } = useGetUser(userId, {
    query: { enabled: !!userId, queryKey: getGetUserQueryKey(userId) },
  });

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

  return (
    <div className="min-h-screen bg-background pt-14">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="border border-border rounded-lg bg-card overflow-hidden mb-6">
          <div className="h-32 bg-gradient-to-br from-primary/15 to-secondary/10" />
          <div className="px-6 pb-6 -mt-12">
            <div className="w-20 h-20 rounded-full bg-primary/20 border-4 border-card flex items-center justify-center text-2xl font-bold text-primary mb-3">
              {user.name.charAt(0)}
            </div>
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-bold text-foreground" data-testid="text-username">{user.name}</h1>
                  {user.isVerified && (
                    <span className="flex items-center gap-1 text-xs border border-primary/30 bg-primary/10 text-primary rounded px-2 py-0.5">
                      <CheckCircle className="w-3 h-3" /> Verified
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
              <div className="flex gap-3">
                {user.websiteUrl && (
                  <a href={user.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-website">
                    <Globe className="w-4 h-4" />
                  </a>
                )}
                {user.linkedinUrl && (
                  <a href={user.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-linkedin">
                    <Linkedin className="w-4 h-4" />
                  </a>
                )}
                <a href={`mailto:${user.email}`} className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-email">
                  <Mail className="w-4 h-4" />
                </a>
              </div>
            </div>

            {user.bio && <p className="text-sm text-muted-foreground mt-4 leading-relaxed" data-testid="text-bio">{user.bio}</p>}

            <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-border">
              <div className="text-center">
                <p className="text-lg font-bold text-foreground" data-testid="text-credit-count">{user.creditCount}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Credits</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-foreground">{user.followerCount}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Followers</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-foreground">{user.followingCount}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Following</p>
              </div>
            </div>
          </div>
        </div>

        {/* Credits */}
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4">Verified Credits</h2>
        {verifiedCredits.length === 0 ? (
          <div className="border border-border rounded-lg bg-card p-8 text-center">
            <Film className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No verified credits yet.</p>
            <p className="text-xs text-muted-foreground mt-1">Your story starts here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {verifiedCredits.map((credit) => (
              <div key={credit.id} className="border border-border rounded-lg bg-card p-4 hover:border-border/80 transition-colors" data-testid={`credit-${credit.id}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-semibold uppercase tracking-wider ${getDeptColor(credit.department)}`}>
                        {credit.department}
                      </span>
                      <span className="text-[10px] text-muted-foreground">/</span>
                      <span className="text-sm font-medium text-foreground">{credit.role}</span>
                    </div>
                    {credit.specificContribution && (
                      <p className="text-xs text-muted-foreground italic mt-1">"{credit.specificContribution}"</p>
                    )}
                    <Link href={`/projects/${credit.projectId}`}>
                      <span className="inline-flex items-center gap-1 mt-2 text-xs text-primary hover:underline cursor-pointer" data-testid={`link-project-${credit.id}`}>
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

        {pendingCredits.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4">Pending Review</h2>
            <div className="space-y-3">
              {pendingCredits.map((credit) => (
                <div key={credit.id} className="border border-border/50 rounded-lg bg-card/50 p-4 opacity-60" data-testid={`pending-credit-${credit.id}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs text-muted-foreground">{credit.department} / {credit.role}</span>
                      <Link href={`/projects/${credit.projectId}`}>
                        <span className="block text-xs text-primary hover:underline cursor-pointer mt-1">{credit.project.title}</span>
                      </Link>
                    </div>
                    <span className="text-[10px] text-muted-foreground border border-border rounded px-1.5 py-0.5 shrink-0">Pending</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

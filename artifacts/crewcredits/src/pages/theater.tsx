import { useState, useRef } from "react";
import { useParams, Link } from "wouter";
import { ArrowLeft, CheckCircle } from "lucide-react";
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

export default function TheaterPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = parseInt(id ?? "0");
  const [isPaused, setIsPaused] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: project, isLoading } = useGetProject(projectId, {
    query: { enabled: !!projectId, queryKey: getGetProjectQueryKey(projectId) },
  });

  const verifiedCredits = (project?.credits as CreditWithUser[] | undefined)?.filter(
    (c) => c.verificationStatus === "verified",
  ) ?? [];

  const departments = [...new Set(verifiedCredits.map((c) => c.department))].sort();

  const groupedByDept: Record<string, CreditWithUser[]> = {};
  for (const c of verifiedCredits) {
    if (!groupedByDept[c.department]) groupedByDept[c.department] = [];
    groupedByDept[c.department].push(c);
  }

  function scrollToDept(dept: string) {
    const el = document.getElementById(`dept-${dept.replace(/\s+/g, "-")}`);
    el?.scrollIntoView({ behavior: "smooth" });
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white">
        <div className="text-center">
          <p className="text-xl mb-4">Project not found</p>
          <Link href="/explore" className="text-primary underline">Back to Explore</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black flex overflow-hidden">
      {/* Side nav */}
      <div className="w-48 shrink-0 bg-black border-r border-white/5 pt-16 pb-4 overflow-y-auto flex flex-col">
        <Link href="/explore">
          <button className="flex items-center gap-1.5 text-xs text-white/50 hover:text-white transition-colors mb-6 px-4" data-testid="button-back">
            <ArrowLeft className="w-3 h-3" />
            Back
          </button>
        </Link>
        <div className="px-4 mb-6">
          <p className="text-[10px] uppercase tracking-wider text-primary/70 font-semibold mb-1">
            {project.title}
          </p>
          {project.releaseYear && <p className="text-[10px] text-white/30">{project.releaseYear}</p>}
          {project.studio && <p className="text-[10px] text-white/30">{project.studio}</p>}
        </div>
        <p className="text-[10px] uppercase tracking-wider text-white/20 font-semibold px-4 mb-3">Departments</p>
        <div className="space-y-1 px-2">
          {departments.map((dept) => (
            <button
              key={dept}
              onClick={() => scrollToDept(dept)}
              className="w-full text-left text-xs text-white/50 hover:text-primary transition-colors px-2 py-1 rounded hover:bg-white/5"
              data-testid={`button-dept-${dept}`}
            >
              {dept}
            </button>
          ))}
        </div>
      </div>

      {/* Theater view */}
      <div className="flex-1 relative overflow-hidden bg-black">
        <div
          className="absolute inset-0 overflow-hidden"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {verifiedCredits.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <p className="text-white/40 text-sm">No verified credits yet</p>
                <p className="text-white/20 text-xs mt-2">Credits will appear here once approved</p>
              </div>
            </div>
          ) : (
            <div
              ref={scrollRef}
              className="theater-scroll text-center px-16 py-8"
              style={{ animationPlayState: isPaused ? "paused" : "running" }}
            >
              {/* Title card */}
              <div className="mb-16">
                <p className="text-white/30 text-sm tracking-[0.5em] uppercase mb-4">{project.studio}</p>
                <h1 className="text-5xl font-bold text-white tracking-wide mb-2">{project.title}</h1>
                {project.releaseYear && <p className="text-white/40 text-sm">{project.releaseYear}</p>}
              </div>

              {/* Credits by department */}
              {departments.map((dept) => (
                <div
                  key={dept}
                  id={`dept-${dept.replace(/\s+/g, "-")}`}
                  className="mb-16"
                >
                  <p className="text-primary text-lg font-bold tracking-[0.3em] uppercase mb-8">
                    {dept}
                  </p>
                  <div className="space-y-4">
                    {groupedByDept[dept]?.map((credit) => (
                      <div key={credit.id} className="group" data-testid={`credit-${credit.id}`}>
                        <Link href={`/profile/${credit.userId}`}>
                          <p className="text-white text-xl font-light tracking-wide hover:text-primary transition-colors cursor-pointer">
                            {credit.user.name}
                            {credit.user.isVerified && (
                              <CheckCircle className="inline w-3.5 h-3.5 ml-2 text-primary" />
                            )}
                          </p>
                        </Link>
                        <p className="text-white/50 text-sm">{credit.role}</p>
                        {credit.specificContribution && (
                          <p className="text-white/30 text-xs italic mt-0.5">
                            {credit.specificContribution}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* End card */}
              <div className="mt-16 mb-[80vh]">
                <div className="w-12 h-px bg-white/20 mx-auto mb-8" />
                <p className="text-white/20 text-xs tracking-[0.5em] uppercase">End Credits</p>
                <p className="text-white/10 text-xs mt-2">CrewCredits — Granular film attribution</p>
              </div>
            </div>
          )}
        </div>

        {/* Pause indicator */}
        {isPaused && (
          <div className="absolute top-4 right-4 text-[10px] text-white/30 uppercase tracking-widest">
            Paused
          </div>
        )}
      </div>
    </div>
  );
}

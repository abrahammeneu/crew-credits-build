import { CheckCircle, X, Film, User } from "lucide-react";
import {
  useListCredits,
  useApproveCredit,
  useRejectCredit,
  getListCreditsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { Link } from "wouter";

export default function AdminPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: pendingCredits, isLoading } = useListCredits({ status: "pending" });
  const approveCredit = useApproveCredit();
  const rejectCredit = useRejectCredit();

  if (!user?.isAdmin) {
    return (
      <div className="min-h-screen bg-background pt-14 flex items-center justify-center">
        <div className="text-center">
          <p className="text-foreground">Access denied</p>
          <Link href="/" className="text-primary underline text-sm mt-2 block">Go home</Link>
        </div>
      </div>
    );
  }

  function handleApprove(id: number) {
    approveCredit.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Credit approved", description: "The credit is now verified and visible." });
        queryClient.invalidateQueries({ queryKey: getListCreditsQueryKey({ status: "pending" }) });
      },
      onError: () => toast({ title: "Error", description: "Failed to approve", variant: "destructive" }),
    });
  }

  function handleReject(id: number) {
    rejectCredit.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Credit rejected" });
        queryClient.invalidateQueries({ queryKey: getListCreditsQueryKey({ status: "pending" }) });
      },
      onError: () => toast({ title: "Error", description: "Failed to reject", variant: "destructive" }),
    });
  }

  return (
    <div className="min-h-screen bg-background pt-14">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-foreground mb-2">Admin Panel</h1>
        <p className="text-sm text-muted-foreground mb-6">Review and approve pending credit claims</p>

        {isLoading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="border border-border rounded-lg bg-card p-4 animate-pulse h-24" />
            ))}
          </div>
        ) : pendingCredits && pendingCredits.length > 0 ? (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">{pendingCredits.length} credit{pendingCredits.length !== 1 ? "s" : ""} awaiting review</p>
            {pendingCredits.map((credit) => (
              <div key={credit.id} className="border border-border rounded-lg bg-card p-4" data-testid={`credit-${credit.id}`}>
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link href={`/profile/${credit.userId}`}>
                        <span className="flex items-center gap-1 text-sm font-semibold text-foreground hover:text-primary transition-colors cursor-pointer">
                          <User className="w-3 h-3" /> {credit.user.name}
                        </span>
                      </Link>
                      <span className="text-muted-foreground text-xs">claims</span>
                    </div>
                    <div className="mt-1">
                      <span className="text-xs text-primary">{credit.department}</span>
                      <span className="text-muted-foreground text-xs mx-1">/</span>
                      <span className="text-sm font-medium text-foreground">{credit.role}</span>
                    </div>
                    {credit.specificContribution && (
                      <p className="text-xs text-muted-foreground italic mt-1">"{credit.specificContribution}"</p>
                    )}
                    <Link href={`/projects/${credit.projectId}`}>
                      <span className="inline-flex items-center gap-1 mt-2 text-xs text-primary hover:underline cursor-pointer">
                        <Film className="w-3 h-3" /> {credit.project.title}
                      </span>
                    </Link>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Submitted {new Date(credit.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => handleApprove(credit.id)}
                      disabled={approveCredit.isPending}
                      className="flex items-center gap-1.5 text-xs bg-primary/10 border border-primary/30 text-primary rounded px-3 py-1.5 hover:bg-primary/20 transition-colors disabled:opacity-50"
                      data-testid={`button-approve-${credit.id}`}
                    >
                      <CheckCircle className="w-3 h-3" /> Approve
                    </button>
                    <button
                      onClick={() => handleReject(credit.id)}
                      disabled={rejectCredit.isPending}
                      className="flex items-center gap-1.5 text-xs bg-destructive/10 border border-destructive/30 text-destructive rounded px-3 py-1.5 hover:bg-destructive/20 transition-colors disabled:opacity-50"
                      data-testid={`button-reject-${credit.id}`}
                    >
                      <X className="w-3 h-3" /> Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-border rounded-lg bg-card p-12 text-center">
            <CheckCircle className="w-10 h-10 text-primary mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground">All caught up</p>
            <p className="text-xs text-muted-foreground mt-1">No pending credits awaiting review.</p>
          </div>
        )}
      </div>
    </div>
  );
}

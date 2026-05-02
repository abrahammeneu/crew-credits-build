import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle, Clock, X, Copy, Plus, Film } from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  useListMyInvites,
  useCreateInvite,
  useCreateCredit,
  useListProjects,
  useGetUserCredits,
  getListMyInvitesQueryKey,
  getGetUserCreditsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";

const DEPARTMENTS = [
  "Animation", "VFX", "Lighting", "Rendering", "Modeling",
  "Rigging", "Compositing", "FX", "Matte Painting", "Sound", "Color",
];

const creditSchema = z.object({
  projectId: z.coerce.number().min(1, "Select a project"),
  department: z.string().min(1, "Select a department"),
  role: z.string().min(1, "Enter your role"),
  specificContribution: z.string().optional(),
});
type CreditValues = z.infer<typeof creditSchema>;

export default function DashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"credits" | "invites">("credits");

  const { data: myCredits, isLoading: creditsLoading } = useGetUserCredits(user!.id);
  const { data: projects } = useListProjects();
  const { data: invites, isLoading: invitesLoading } = useListMyInvites();

  const createCredit = useCreateCredit();
  const createInvite = useCreateInvite();

  const form = useForm<CreditValues>({
    resolver: zodResolver(creditSchema),
    defaultValues: { projectId: 0, department: "", role: "", specificContribution: "" },
  });

  function onSubmitCredit(values: CreditValues) {
    createCredit.mutate(
      { data: values },
      {
        onSuccess: () => {
          toast({ title: "Credit submitted", description: "Your credit claim is pending admin review." });
          form.reset();
          queryClient.invalidateQueries({ queryKey: getGetUserCreditsQueryKey(user!.id) });
        },
        onError: (err: unknown) => {
          const msg = (err as { data?: { error?: string } })?.data?.error ?? "Failed to submit";
          toast({ title: "Error", description: msg, variant: "destructive" });
        },
      },
    );
  }

  function handleGenerateInvite() {
    createInvite.mutate(undefined, {
      onSuccess: () => {
        toast({ title: "Invite generated", description: "Share this code with a colleague." });
        queryClient.invalidateQueries({ queryKey: getListMyInvitesQueryKey() });
      },
    });
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied", description: "Invite code copied to clipboard." });
  }

  return (
    <div className="min-h-screen bg-background pt-14">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground">Manage your credits and invites</p>
          </div>
          {user?.isAdmin && (
            <a href="/admin" className="text-xs border border-primary/30 text-primary px-3 py-1.5 rounded hover:bg-primary/10 transition-colors">
              Admin Panel
            </a>
          )}
        </div>

        <div className="flex gap-4 border-b border-border mb-6">
          {(["credits", "invites"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`pb-2 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
                activeTab === t
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`tab-${t}`}
            >
              {t}
            </button>
          ))}
        </div>

        {activeTab === "credits" ? (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="border border-border rounded-lg bg-card p-5">
              <h2 className="text-sm font-semibold text-foreground mb-4">Claim a Credit</h2>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmitCredit)} className="space-y-4">
                  <FormField control={form.control} name="projectId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Project</FormLabel>
                      <FormControl>
                        <select
                          {...field}
                          className="w-full text-sm bg-background border border-border rounded px-3 py-2 text-foreground"
                          data-testid="select-project"
                        >
                          <option value={0}>Select a project...</option>
                          {projects?.map((p) => (
                            <option key={p.id} value={p.id}>{p.title}{p.releaseYear ? ` (${p.releaseYear})` : ""}</option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="department" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Department</FormLabel>
                      <FormControl>
                        <select
                          {...field}
                          className="w-full text-sm bg-background border border-border rounded px-3 py-2 text-foreground"
                          data-testid="select-department"
                        >
                          <option value="">Select department...</option>
                          {DEPARTMENTS.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="role" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Role</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g. Lead Character Modeler" className="bg-background border-border" data-testid="input-role" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="specificContribution" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specific Contribution <span className="text-muted-foreground">(optional)</span></FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g. Modeled Queen Poppy's hair system" className="bg-background border-border" data-testid="input-contribution" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <Button
                    type="submit"
                    disabled={createCredit.isPending}
                    className="w-full bg-primary text-primary-foreground hover:opacity-90"
                    data-testid="button-submit-credit"
                  >
                    {createCredit.isPending ? "Submitting..." : "Submit Credit"}
                  </Button>
                </form>
              </Form>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-foreground mb-3">My Credits</h2>
              {creditsLoading ? (
                <div className="space-y-2">
                  {[1,2,3].map(i => <div key={i} className="h-16 bg-card border border-border rounded animate-pulse" />)}
                </div>
              ) : myCredits && myCredits.length > 0 ? (
                <div className="space-y-2">
                  {myCredits.map((c) => (
                    <div key={c.id} className="border border-border rounded-lg bg-card p-3" data-testid={`credit-${c.id}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-foreground">{c.role}</p>
                          <p className="text-[10px] text-muted-foreground">{c.department} — {c.project.title}</p>
                          {c.specificContribution && (
                            <p className="text-[10px] text-muted-foreground/70 italic mt-0.5">"{c.specificContribution}"</p>
                          )}
                        </div>
                        <span className={`shrink-0 flex items-center gap-1 text-[10px] rounded px-1.5 py-0.5 border ${
                          c.verificationStatus === "verified"
                            ? "text-primary border-primary/30 bg-primary/10"
                            : c.verificationStatus === "rejected"
                            ? "text-destructive border-destructive/30 bg-destructive/10"
                            : "text-muted-foreground border-border"
                        }`}>
                          {c.verificationStatus === "verified" && <CheckCircle className="w-3 h-3" />}
                          {c.verificationStatus === "pending" && <Clock className="w-3 h-3" />}
                          {c.verificationStatus === "rejected" && <X className="w-3 h-3" />}
                          {c.verificationStatus}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border border-border rounded-lg bg-card p-6 text-center">
                  <Film className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">No credits submitted yet.</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="border border-border rounded-lg bg-card p-5">
              <h2 className="text-sm font-semibold text-foreground mb-2">Generate Invite</h2>
              <p className="text-xs text-muted-foreground mb-4">
                Share invite codes with VFX colleagues to bring them onto the platform.
              </p>
              <Button
                onClick={handleGenerateInvite}
                disabled={createInvite.isPending}
                className="w-full bg-primary text-primary-foreground hover:opacity-90"
                data-testid="button-generate-invite"
              >
                <Plus className="w-4 h-4 mr-2" />
                {createInvite.isPending ? "Generating..." : "Generate New Code"}
              </Button>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground mb-3">My Invites</h2>
              {invitesLoading ? (
                <div className="space-y-2">
                  {[1,2].map(i => <div key={i} className="h-12 bg-card border border-border rounded animate-pulse" />)}
                </div>
              ) : invites && invites.length > 0 ? (
                <div className="space-y-2">
                  {invites.map((inv) => (
                    <div key={inv.id} className="border border-border rounded-lg bg-card p-3 flex items-center justify-between gap-3" data-testid={`invite-${inv.id}`}>
                      <div>
                        <p className="text-xs font-mono text-foreground tracking-wider">{inv.inviteCode}</p>
                        <p className={`text-[10px] ${inv.status === "used" ? "text-muted-foreground" : "text-primary"}`}>
                          {inv.status === "used" ? "Used" : "Available"}
                        </p>
                      </div>
                      {inv.status === "pending" && (
                        <button
                          onClick={() => copyToClipboard(inv.inviteCode)}
                          className="text-muted-foreground hover:text-foreground transition-colors"
                          data-testid={`button-copy-${inv.id}`}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border border-border rounded-lg bg-card p-6 text-center">
                  <p className="text-xs text-muted-foreground">No invites generated yet.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

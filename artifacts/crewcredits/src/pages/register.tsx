import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useLocation } from "wouter";
import { Film, ArrowRight, CheckCircle } from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useRegister, useValidateInvite } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";

const inviteSchema = z.object({ code: z.string().min(1, "Enter your invite code") });
const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  specialty: z.string().optional(),
});
type InviteValues = z.infer<typeof inviteSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [, setLocation] = useLocation();
  const { setAuth } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState<"invite" | "profile">("invite");
  const [validatedCode, setValidatedCode] = useState("");

  const validateInvite = useValidateInvite();
  const registerMutation = useRegister();

  const inviteForm = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { code: "" },
  });

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", specialty: "" },
  });

  function onValidateInvite(values: InviteValues) {
    validateInvite.mutate(
      { data: { code: values.code } },
      {
        onSuccess: () => {
          setValidatedCode(values.code);
          setStep("profile");
        },
        onError: () => {
          toast({ title: "Invalid code", description: "This invite code is invalid or has already been used.", variant: "destructive" });
        },
      },
    );
  }

  function onRegister(values: RegisterValues) {
    registerMutation.mutate(
      { data: { ...values, inviteCode: validatedCode } },
      {
        onSuccess: (res) => {
          setAuth(res.user, res.token);
          setLocation("/dashboard");
        },
        onError: (err: unknown) => {
          const msg = (err as { data?: { error?: string } })?.data?.error ?? "Registration failed";
          toast({ title: "Error", description: msg, variant: "destructive" });
        },
      },
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-8">
          <Film className="w-6 h-6 text-primary" />
          <span className="font-bold tracking-widest text-foreground text-lg uppercase">CrewCredits</span>
        </div>

        <div className="border border-border rounded-lg p-8 bg-card">
          {step === "invite" ? (
            <>
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-full border border-primary/30 bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Film className="w-5 h-5 text-primary" />
                </div>
                <h1 className="text-xl font-semibold text-foreground mb-1">You're invited</h1>
                <p className="text-sm text-muted-foreground">
                  CrewCredits is invite-only during beta. Enter your code to continue.
                </p>
              </div>

              <Form {...inviteForm}>
                <form onSubmit={inviteForm.handleSubmit(onValidateInvite)} className="space-y-4">
                  <FormField
                    control={inviteForm.control}
                    name="code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Invite Code</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="XXXXXXXXXXXXXXXX"
                            className="bg-background border-border font-mono tracking-widest text-center uppercase"
                            data-testid="input-invite-code"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    className="w-full bg-primary text-primary-foreground hover:opacity-90"
                    disabled={validateInvite.isPending}
                    data-testid="button-validate-invite"
                  >
                    {validateInvite.isPending ? "Checking..." : (
                      <span className="flex items-center gap-2">Continue <ArrowRight className="w-4 h-4" /></span>
                    )}
                  </Button>
                </form>
              </Form>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-6">
                <CheckCircle className="w-4 h-4 text-primary" />
                <span className="text-sm text-primary">Invite code accepted</span>
              </div>
              <h1 className="text-xl font-semibold text-foreground mb-1">Create your profile</h1>
              <p className="text-sm text-muted-foreground mb-6">Tell the industry who you are.</p>

              <Form {...registerForm}>
                <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
                  <FormField control={registerForm.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Jane Smith" className="bg-background border-border" data-testid="input-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={registerForm.control} name="email" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input {...field} type="email" placeholder="jane@studio.com" className="bg-background border-border" data-testid="input-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={registerForm.control} name="password" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input {...field} type="password" placeholder="••••••••" className="bg-background border-border" data-testid="input-password" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={registerForm.control} name="specialty" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specialty <span className="text-muted-foreground">(optional)</span></FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g. Senior Character Modeler" className="bg-background border-border" data-testid="input-specialty" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <Button
                    type="submit"
                    className="w-full bg-primary text-primary-foreground hover:opacity-90"
                    disabled={registerMutation.isPending}
                    data-testid="button-submit"
                  >
                    {registerMutation.isPending ? "Creating account..." : "Join CrewCredits"}
                  </Button>
                </form>
              </Form>
            </>
          )}

          <p className="text-sm text-muted-foreground text-center mt-6">
            Already a member?{" "}
            <Link href="/login" className="text-primary hover:underline" data-testid="link-login">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

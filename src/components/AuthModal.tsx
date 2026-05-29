import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { signUpSchema, loginSchema } from "@/lib/schemas";

type Props = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  defaultTab?: "signup" | "login";
};

async function destinationForUser(userId: string): Promise<"/admin" | "/dashboard" | "/dashboard/premium"> {
  const { data: roleData } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();
  if (roleData?.role === "admin") return "/admin";

  const { data } = await supabase
    .from("subscriptions")
    .select("status")
    .eq("user_id", userId)
    .eq("status", "active")
    .limit(1);
  return data && data.length > 0 ? "/dashboard/premium" : "/dashboard";
}

export function AuthModal({ open, onOpenChange, defaultTab = "signup" }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"signup" | "login">(defaultTab);

  const [signUp, setSignUp] = useState({ fullName: "", email: "", password: "", marketingConsent: false });
  const [suErrors, setSuErrors] = useState<Record<string, string>>({});
  const [suLoading, setSuLoading] = useState(false);

  const [login, setLogin] = useState({ email: "", password: "" });
  const [liErrors, setLiErrors] = useState<Record<string, string>>({});
  const [liLoading, setLiLoading] = useState(false);

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    const parsed = signUpSchema.safeParse(signUp);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => (errs[i.path[0] as string] = i.message));
      setSuErrors(errs);
      return;
    }
    setSuErrors({});
    setSuLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: {
          full_name: parsed.data.fullName,
          marketing_consent: parsed.data.marketingConsent,
        },
      },
    });
    setSuLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      toast.success("Welcome!");
      onOpenChange(false);
      const to = await destinationForUser(data.session.user.id);
      router.navigate({ to });
    } else {
      toast.success("Check your email to confirm your account.");
      onOpenChange(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const parsed = loginSchema.safeParse(login);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => (errs[i.path[0] as string] = i.message));
      setLiErrors(errs);
      return;
    }
    setLiErrors({});
    setLiLoading(true);
    const { data: liData, error } = await supabase.auth.signInWithPassword(parsed.data);
    setLiLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Welcome back");
    onOpenChange(false);
    const to = liData.user ? await destinationForUser(liData.user.id) : "/dashboard";
    router.navigate({ to });
  }


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Welcome to Reel Foundry</DialogTitle>
          <DialogDescription>Sign up or log in to manage your subscription.</DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as "signup" | "login")} className="mt-2">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signup">Sign up</TabsTrigger>
            <TabsTrigger value="login">Login</TabsTrigger>
          </TabsList>

          <TabsContent value="signup" className="mt-4">
            <form onSubmit={handleSignUp} className="space-y-4" noValidate>
              <div>
                <Label htmlFor="su-name">Full name</Label>
                <Input
                  id="su-name"
                  value={signUp.fullName}
                  onChange={(e) => setSignUp({ ...signUp, fullName: e.target.value })}
                />
                {suErrors.fullName && <p className="mt-1 text-xs text-destructive">{suErrors.fullName}</p>}
              </div>
              <div>
                <Label htmlFor="su-email">Email</Label>
                <Input
                  id="su-email"
                  type="email"
                  value={signUp.email}
                  onChange={(e) => setSignUp({ ...signUp, email: e.target.value })}
                />
                {suErrors.email && <p className="mt-1 text-xs text-destructive">{suErrors.email}</p>}
              </div>
              <div>
                <Label htmlFor="su-pass">Password</Label>
                <Input
                  id="su-pass"
                  type="password"
                  value={signUp.password}
                  onChange={(e) => setSignUp({ ...signUp, password: e.target.value })}
                />
                {suErrors.password && <p className="mt-1 text-xs text-destructive">{suErrors.password}</p>}
              </div>
              <div className="flex items-start gap-2">
                <Checkbox
                  id="su-consent"
                  checked={signUp.marketingConsent}
                  onCheckedChange={(c) => setSignUp({ ...signUp, marketingConsent: c === true })}
                />
                <Label htmlFor="su-consent" className="text-xs leading-snug text-muted-foreground">
                  I agree to receive marketing emails and agree to the privacy policy.
                </Label>
              </div>
              <Button type="submit" className="w-full" disabled={suLoading}>
                {suLoading ? "Creating account..." : "Create account"}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="login" className="mt-4">
            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              <div>
                <Label htmlFor="li-email">Email</Label>
                <Input
                  id="li-email"
                  type="email"
                  value={login.email}
                  onChange={(e) => setLogin({ ...login, email: e.target.value })}
                />
                {liErrors.email && <p className="mt-1 text-xs text-destructive">{liErrors.email}</p>}
              </div>
              <div>
                <Label htmlFor="li-pass">Password</Label>
                <Input
                  id="li-pass"
                  type="password"
                  value={login.password}
                  onChange={(e) => setLogin({ ...login, password: e.target.value })}
                />
                {liErrors.password && <p className="mt-1 text-xs text-destructive">{liErrors.password}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={liLoading}>
                {liLoading ? "Signing in..." : "Sign in"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
import { createFileRoute, useRouter, useSearch, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Sparkles, UserCheck } from "lucide-react";

export const Route = createFileRoute("/dashboard/")({
  component: DashboardIndex,
  validateSearch: (s: Record<string, unknown>) => ({
    checkout: typeof s.checkout === "string" ? s.checkout : undefined,
  }),
});

type Profile = {
  id: string;
  full_name: string | null;
  role: string;
  marketing_consent: boolean;
};
type Subscription = {
  id: string;
  status: string;
  tier_name: string | null;
  current_period_end: string | null;
};
type ContactMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  status: string;
  created_at: string;
};

function DashboardIndex() {
  const router = useRouter();
  const search = useSearch({ from: "/dashboard/" });
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subs, setSubs] = useState<Subscription[] | null>(null);
  const [messages, setMessages] = useState<ContactMessage[] | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.navigate({ to: "/" });
  }, [loading, user, router]);

  useEffect(() => {
    if (search.checkout === "success") {
      toast.success("Payment successful! Activating your subscription...");
    }
  }, [search.checkout]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: p }, { data: s }, { data: m }] = await Promise.all([
        supabase.from("profiles").select("id, full_name, role, marketing_consent").eq("id", user.id).maybeSingle(),
        supabase.from("subscriptions").select("id, status, tier_name, current_period_end").eq("user_id", user.id),
        supabase
          .from("contact_messages")
          .select("id, name, email, message, status, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);
      setProfile(p as Profile | null);
      setSubs((s as Subscription[]) ?? []);
      setMessages((m as ContactMessage[]) ?? []);
    })();
  }, [user]);

  // Auto-redirect paid subscribers to the premium dashboard
  useEffect(() => {
    if (subs && subs.some((s) => s.status === "active")) {
      router.navigate({ to: "/dashboard/premium", replace: true });
    }
  }, [subs, router]);

  async function toggleMarketing(checked: boolean) {
    if (!profile) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ marketing_consent: checked })
      .eq("id", profile.id);
    setSaving(false);
    if (error) return toast.error("Couldn't update preference");
    setProfile({ ...profile, marketing_consent: checked });
    toast.success("Saved");
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.navigate({ to: "/" });
  }

  if (loading || !user || subs === null) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/40">
        <div className="container mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <Sparkles className="h-5 w-5 text-primary" />
            Reel Foundry
          </Link>
          <Button variant="outline" onClick={signOut}>Sign out</Button>
        </div>
      </header>

      <main className="container mx-auto max-w-5xl px-4 py-12">
        <h1 className="text-3xl font-semibold tracking-tight">
          Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.
        </h1>
        <div className="mt-2 flex items-center gap-3">
          <p className="text-muted-foreground">{user.email}</p>
          <Badge variant="secondary" className="gap-1">
            <UserCheck className="h-3 w-3" /> Lead
          </Badge>
        </div>

        <section className="mt-10 rounded-2xl border border-border/60 bg-card p-8">
          <h2 className="text-xl font-semibold">You're on the Lead list</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Upgrade to a paid tier to unlock the premium media library, downloads, and priority support.
          </p>
          <Link to="/" hash="pricing">
            <Button className="mt-4">View pricing</Button>
          </Link>
        </section>

        <section className="mt-8 rounded-2xl border border-border/60 bg-card p-6">
          <h2 className="text-lg font-semibold">Preferences</h2>
          <div className="mt-4 flex items-start gap-2">
            <Checkbox
              id="marketing"
              checked={profile?.marketing_consent ?? false}
              disabled={saving || !profile}
              onCheckedChange={(c) => toggleMarketing(c === true)}
            />
            <Label htmlFor="marketing" className="text-sm leading-snug text-muted-foreground">
              Receive marketing emails.{" "}
              <Link to="/unsubscribe" className="text-primary underline">Unsubscribe</Link>
            </Label>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-border/60 bg-card p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">Your contact messages</h2>
            <Link to="/" hash="contact" className="text-sm text-primary underline">
              Send a new one
            </Link>
          </div>
          {messages === null ? (
            <p className="mt-4 text-sm text-muted-foreground">Loading…</p>
          ) : messages.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              You haven't sent any messages yet. Anything you submit while signed in will appear here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border/60">
              {messages.map((m) => (
                <li key={m.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">{m.name}</p>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="capitalize">{m.status}</Badge>
                      <p className="text-xs text-muted-foreground">
                        {new Date(m.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{m.email}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-foreground/90">{m.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
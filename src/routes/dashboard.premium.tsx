import { createFileRoute, useRouter, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Crown, PlayCircle, Image as ImageIcon, Music2, Film, Download } from "lucide-react";

export const Route = createFileRoute("/dashboard/premium")({
  component: PremiumDashboard,
});

type Subscription = {
  id: string;
  status: string;
  tier_name: string | null;
  current_period_end: string | null;
};

function PremiumDashboard() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [subs, setSubs] = useState<Subscription[] | null>(null);

  useEffect(() => {
    if (!loading && !user) router.navigate({ to: "/" });
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("subscriptions")
        .select("id, status, tier_name, current_period_end")
        .eq("user_id", user.id);
      setSubs((data as Subscription[]) ?? []);
    })();
  }, [user]);

  const active = subs?.find((s) => s.status === "active");

  // Gate: non-subscribers get bounced back to the standard dashboard
  useEffect(() => {
    if (subs && !active) {
      router.navigate({ to: "/dashboard", replace: true });
    }
  }, [subs, active, router]);

  async function signOut() {
    await supabase.auth.signOut();
    router.navigate({ to: "/" });
  }

  if (loading || !user || subs === null || !active) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        Loading premium experience...
      </div>
    );
  }

  const collections = [
    { icon: Film, label: "Featured Films", count: 24 },
    { icon: Music2, label: "Audio Sessions", count: 58 },
    { icon: ImageIcon, label: "Photo Sets", count: 112 },
    { icon: Download, label: "Source Files", count: 41 },
    { icon: PlayCircle, label: "Live Streams", count: 7 },
    { icon: Crown, label: "Members-only Drops", count: 18 },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/40">
        <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <Sparkles className="h-5 w-5 text-primary" />
            Reel Foundry
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground">
              Account
            </Link>
            <Button variant="outline" onClick={signOut}>Sign out</Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge className="gap-1 bg-primary text-primary-foreground">
              <Crown className="h-3 w-3" /> Paid Subscriber
            </Badge>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
              Premium Library
            </h1>
            <p className="mt-2 text-muted-foreground">
              Your <span className="text-foreground">{active.tier_name ?? "Premium"}</span> tier unlocks the full media catalog.
            </p>
          </div>
          {active.current_period_end && (
            <p className="text-sm text-muted-foreground">
              Renews {new Date(active.current_period_end).toLocaleDateString()}
            </p>
          )}
        </div>

        <section className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map(({ icon: Icon, label, count }) => (
            <div
              key={label}
              className="group relative aspect-video overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-card to-primary/5 transition hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
            >
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
                <Icon className="h-9 w-9 text-primary" />
                <p className="text-base font-medium">{label}</p>
                <p className="text-xs text-muted-foreground">{count} items</p>
              </div>
              <PlayCircle className="absolute right-3 top-3 h-5 w-5 text-muted-foreground/60 transition group-hover:text-primary" />
            </div>
          ))}
        </section>

        <section className="mt-12 rounded-2xl border border-border/60 bg-card p-8">
          <h2 className="text-lg font-semibold">Continue watching</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Picks based on your recent activity.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="aspect-video rounded-xl bg-muted/40" />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
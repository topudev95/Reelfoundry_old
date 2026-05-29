import { Button } from "@/components/ui/button";
import { ArrowRight, Play, TrendingUp, ShieldCheck } from "lucide-react";

export function Hero({ onSignUp }: { onSignUp: () => void }) {
  return (
    <section className="relative overflow-hidden border-b border-border/40">
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[600px] w-[900px] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(closest-side, var(--primary), transparent)" }}
      />
      <div className="container mx-auto grid max-w-6xl gap-12 px-4 py-20 md:grid-cols-2 md:py-28 md:items-center">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/50 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            Now Accepting Q3 Subscribers
          </span>
          <h1 className="mt-6 text-5xl font-black uppercase leading-[0.95] tracking-tight md:text-7xl">
            Content <span className="italic text-primary">forged</span>
            <br />
            for growth
          </h1>
          <div className="mt-6 inline-block rounded-lg border border-primary/30 bg-card/60 px-4 py-3 text-sm text-muted-foreground">
            Subscription short-form video for brands. Reels, TikToks and YouTube
            Shorts — produced monthly, delivered to your inbox, ready to post.
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><Play className="h-3.5 w-3.5 text-primary" /> Reels, TikToks, Shorts</span>
            <span className="flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5 text-primary" /> Built for growth</span>
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-primary" /> Cancel anytime</span>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <a href="#pricing">View pricing <ArrowRight className="ml-1 h-4 w-4" /></a>
            </Button>
            <Button size="lg" variant="outline" onClick={onSignUp}>See the work</Button>
          </div>
        </div>
        <div className="relative">
          <div
            className="absolute inset-0 -z-10 rounded-3xl opacity-60 blur-3xl"
            style={{ background: "radial-gradient(closest-side, var(--primary), transparent)" }}
          />
          <div className="grid grid-cols-2 gap-4">
            <div className="aspect-[9/16] translate-y-6 rounded-3xl border border-border bg-gradient-to-b from-card to-secondary shadow-2xl shadow-primary/20" />
            <div className="aspect-[9/16] rounded-3xl border border-border bg-gradient-to-b from-card to-secondary shadow-2xl shadow-primary/20" />
          </div>
        </div>
      </div>
    </section>
  );
}
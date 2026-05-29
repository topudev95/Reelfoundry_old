import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Check, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { createCheckoutSession } from "@/lib/stripe.functions";
import { getPricingTiers } from "@/lib/tiers.functions";

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function Pricing({ onChoose }: { onChoose: (tier: string) => void }) {
  const { user } = useAuth();
  const checkout = useServerFn(createCheckoutSession);
  const fetchTiers = useServerFn(getPricingTiers);
  const { data: tiers = [] } = useQuery({
    queryKey: ["pricing_tiers"],
    queryFn: () => fetchTiers(),
  });
  const [loadingTier, setLoadingTier] = useState<string | null>(null);

  async function handleChoose(tierName: string) {
    if (!user) {
      onChoose(tierName);
      return;
    }
    try {
      setLoadingTier(tierName);
      const { url } = await checkout({
        data: { tier: tierName as "Starter" | "Studio" | "Agency" },
      });
      window.location.href = url;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Checkout failed";
      toast.error(msg);
      setLoadingTier(null);
    }
  }

  return (
    <section id="pricing" className="border-b border-border/40 py-24">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Choose your tier</h2>
          <p className="mt-3 text-muted-foreground">
            Flat monthly pricing. Pause or cancel anytime.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {tiers.map((t) => (
            <div
              key={t.name}
              className={`relative rounded-2xl border bg-card p-8 ${
                t.featured ? "border-primary shadow-lg shadow-primary/10" : "border-border/60"
              }`}
            >
              {t.featured && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                  Most popular
                </span>
              )}
              <h3 className="text-lg font-semibold">{t.name}</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-bold tracking-tight">{formatPrice(t.price_cents, t.currency)}</span>
                <span className="text-sm text-muted-foreground">/month</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{t.description}</p>
              <ul className="mt-6 space-y-2 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button
                className="mt-8 w-full"
                variant={t.featured ? "default" : "outline"}
                disabled={loadingTier === t.name}
                onClick={() => handleChoose(t.name)}
              >
                {loadingTier === t.name ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Starting checkout...</>
                ) : (
                  <>Get {t.name}</>
                )}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
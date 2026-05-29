import { createServerFn } from "@tanstack/react-start";
import { getRequestHost, getRequestHeader } from "@tanstack/react-start/server";
import Stripe from "stripe";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { STRIPE_TIERS, type TierName } from "./stripe-config";

export const createCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ tier: z.enum(["Starter", "Studio", "Agency"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const tier = data.tier as TierName;
    const priceId = STRIPE_TIERS[tier].price_id;

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

    const { data: userData } = await supabase.auth.getUser();
    const email = userData.user?.email;
    if (!email) throw new Error("User email not available");

    // Reuse existing Stripe customer if any
    let customerId: string | undefined;
    const existing = await stripe.customers.list({ email, limit: 1 });
    if (existing.data.length > 0) customerId = existing.data[0].id;

    const proto = getRequestHeader("x-forwarded-proto") ?? "https";
    const host = getRequestHost();
    const origin = `${proto}://${host}`;

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      customer_email: customerId ? undefined : email,
      client_reference_id: userId,
      metadata: { user_id: userId, tier },
      subscription_data: { metadata: { user_id: userId, tier } },
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/dashboard?checkout=success`,
      cancel_url: `${origin}/?checkout=cancelled#pricing`,
    });

    if (!session.url) throw new Error("Failed to create checkout session");
    return { url: session.url };
  });
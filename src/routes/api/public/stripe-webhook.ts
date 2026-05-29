import { createFileRoute } from "@tanstack/react-router";
import Stripe from "stripe";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { tierFromPriceId } from "@/lib/stripe-config";

export const Route = createFileRoute("/api/public/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const signature = request.headers.get("stripe-signature");
        const secret = process.env.STRIPE_WEBHOOK_SECRET;
        const key = process.env.STRIPE_SECRET_KEY;
        if (!signature || !secret || !key) {
          return new Response("Missing signature or secrets", { status: 400 });
        }

        const body = await request.text();
        const stripe = new Stripe(key);

        let event: Stripe.Event;
        try {
          event = await stripe.webhooks.constructEventAsync(body, signature, secret);
        } catch (err) {
          console.error("[stripe-webhook] signature verification failed", err);
          return new Response("Invalid signature", { status: 401 });
        }

        try {
          switch (event.type) {
            case "customer.subscription.created":
            case "customer.subscription.updated": {
              const sub = event.data.object as Stripe.Subscription;
              await upsertSubscription(stripe, sub);
              break;
            }
            case "customer.subscription.deleted": {
              const sub = event.data.object as Stripe.Subscription;
              await supabaseAdmin
                .from("subscriptions")
                .update({ status: "canceled" })
                .eq("stripe_subscription_id", sub.id);
              break;
            }
            case "checkout.session.completed": {
              const session = event.data.object as Stripe.Checkout.Session;
              if (session.mode === "subscription" && session.subscription) {
                const sub = await stripe.subscriptions.retrieve(
                  session.subscription as string,
                );
                await upsertSubscription(stripe, sub, session);
              }
              break;
            }
            default:
              break;
          }
        } catch (err) {
          console.error("[stripe-webhook] handler error", err);
          return new Response("Handler error", { status: 500 });
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});

async function upsertSubscription(
  stripe: Stripe,
  sub: Stripe.Subscription,
  session?: Stripe.Checkout.Session,
) {
  const item = sub.items.data[0];
  const priceId = item?.price.id ?? null;
  const tierName = tierFromPriceId(priceId);

  // Resolve user_id from subscription metadata, session metadata, client_reference_id,
  // or finally by looking up the customer email in auth.users.
  let userId =
    (sub.metadata?.user_id as string | undefined) ??
    (session?.metadata?.user_id as string | undefined) ??
    (session?.client_reference_id ?? undefined);

  const customerId =
    typeof sub.customer === "string" ? sub.customer : sub.customer.id;

  if (!userId) {
    const customer = await stripe.customers.retrieve(customerId);
    if (!customer.deleted && customer.email) {
      const { data } = await supabaseAdmin.auth.admin.listUsers();
      const found = data?.users.find(
        (u) => u.email?.toLowerCase() === customer.email!.toLowerCase(),
      );
      userId = found?.id;
    }
  }

  if (!userId) {
    console.error("[stripe-webhook] could not resolve user_id for sub", sub.id);
    return;
  }

  const currentPeriodEnd = item?.current_period_end
    ? new Date(item.current_period_end * 1000).toISOString()
    : null;

  const { error } = await supabaseAdmin.from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_subscription_id: sub.id,
      stripe_customer_id: customerId,
      status: sub.status,
      tier_name: tierName,
      price_id: priceId,
      current_period_end: currentPeriodEnd,
    },
    { onConflict: "stripe_subscription_id" },
  );
  if (error) console.error("[stripe-webhook] upsert error", error);
}
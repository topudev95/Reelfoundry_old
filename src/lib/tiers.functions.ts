import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type PublicTier = {
  id: string;
  name: string;
  price_cents: number;
  currency: string;
  description: string | null;
  features: string[];
  featured: boolean;
  sort_order: number;
};

export const getPricingTiers = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicTier[]> => {
    const { data, error } = await supabaseAdmin
      .from("pricing_tiers")
      .select("id,name,price_cents,currency,description,features,featured,sort_order")
      .eq("active", true)
      .order("sort_order", { ascending: true });
    if (error) {
      console.error("getPricingTiers failed:", error);
      return [];
    }
    return (data ?? []).map((t) => ({
      ...t,
      features: Array.isArray(t.features) ? (t.features as string[]) : [],
    }));
  },
);

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin access required");
}

export type AdminTier = PublicTier & {
  active: boolean;
  stripe_price_id: string | null;
  stripe_product_id: string | null;
};

export const listAllTiers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminTier[]> => {
    await assertAdmin(context.supabase, context.userId);
    const { data, error } = await supabaseAdmin
      .from("pricing_tiers")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((t) => ({
      id: t.id,
      name: t.name,
      price_cents: t.price_cents,
      currency: t.currency,
      description: t.description,
      features: Array.isArray(t.features) ? (t.features as string[]) : [],
      featured: t.featured,
      sort_order: t.sort_order,
      active: t.active,
      stripe_price_id: t.stripe_price_id,
      stripe_product_id: t.stripe_product_id,
    }));
  });

const tierInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  price_cents: z.number().int().min(0).max(100000000),
  currency: z.string().trim().min(3).max(10).default("usd"),
  description: z.string().trim().max(500).nullable().optional(),
  features: z.array(z.string().trim().min(1).max(200)).max(50).default([]),
  featured: z.boolean().default(false),
  sort_order: z.number().int().min(0).max(10000).default(0),
  active: z.boolean().default(true),
  stripe_price_id: z.string().trim().max(255).nullable().optional(),
  stripe_product_id: z.string().trim().max(255).nullable().optional(),
});

export const createTier = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => tierInputSchema.parse(input))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { error } = await supabaseAdmin.from("pricing_tiers").insert(data);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateTier = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ id: z.string().uuid(), patch: tierInputSchema.partial() }).parse(input),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { error } = await supabaseAdmin
      .from("pricing_tiers")
      .update(data.patch)
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteTier = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { error } = await supabaseAdmin.from("pricing_tiers").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
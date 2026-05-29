import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import Stripe from "stripe";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { STRIPE_TIERS } from "./stripe-config";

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

export const checkIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    return { isAdmin: !!data };
  });

export const getAdminAnalytics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);

    const [profilesRes, subsRes, leadsRes, msgsRes] = await Promise.all([
      supabaseAdmin.from("profiles").select("id, updated_at"),
      supabaseAdmin
        .from("subscriptions")
        .select("id, status, tier_name, price_id, current_period_end, created_at"),
      supabaseAdmin.from("leads").select("id, status, created_at"),
      supabaseAdmin.from("contact_messages").select("id, status, created_at"),
    ]);

    if (profilesRes.error) throw new Error(profilesRes.error.message);
    if (subsRes.error) throw new Error(subsRes.error.message);
    if (leadsRes.error) throw new Error(leadsRes.error.message);
    if (msgsRes.error) throw new Error(msgsRes.error.message);

    const subs = subsRes.data ?? [];
    const activeSubs = subs.filter((s) => s.status === "active");

    // Get unit prices from Stripe for active subs
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    const uniquePriceIds = Array.from(
      new Set(activeSubs.map((s) => s.price_id).filter(Boolean) as string[]),
    );
    const priceMap = new Map<string, number>(); // price_id -> unit_amount (cents)
    await Promise.all(
      uniquePriceIds.map(async (pid) => {
        try {
          const p = await stripe.prices.retrieve(pid);
          priceMap.set(pid, p.unit_amount ?? 0);
        } catch {
          priceMap.set(pid, 0);
        }
      }),
    );

    const mrrCents = activeSubs.reduce(
      (sum, s) => sum + (s.price_id ? priceMap.get(s.price_id) ?? 0 : 0),
      0,
    );

    // Tier breakdown
    const tierCounts: Record<string, number> = {};
    for (const s of activeSubs) {
      const k = s.tier_name ?? "Unknown";
      tierCounts[k] = (tierCounts[k] ?? 0) + 1;
    }

    // Signups over last 30 days
    const days = 30;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const buckets: { date: string; signups: number; leads: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      buckets.push({ date: d.toISOString().slice(0, 10), signups: 0, leads: 0 });
    }
    const bucketIdx = (iso: string) => {
      const d = iso.slice(0, 10);
      return buckets.findIndex((b) => b.date === d);
    };
    for (const p of profilesRes.data ?? []) {
      const i = bucketIdx(p.updated_at as string);
      if (i >= 0) buckets[i].signups += 1;
    }
    for (const l of leadsRes.data ?? []) {
      const i = bucketIdx(l.created_at as string);
      if (i >= 0) buckets[i].leads += 1;
    }

    return {
      totals: {
        users: profilesRes.data?.length ?? 0,
        leads: leadsRes.data?.length ?? 0,
        activeSubs: activeSubs.length,
        totalSubs: subs.length,
        messages: msgsRes.data?.length ?? 0,
        newMessages: (msgsRes.data ?? []).filter((m) => m.status === "new").length,
        mrrCents,
        arrCents: mrrCents * 12,
      },
      tierCounts,
      timeseries: buckets,
    };
  });

export const getAdminUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);

    // Fetch profiles, roles, subs, and auth users in parallel
    const [profilesRes, rolesRes, subsRes, authRes] = await Promise.all([
      supabaseAdmin.from("profiles").select("id, full_name, role, marketing_consent, updated_at"),
      supabaseAdmin.from("user_roles").select("user_id, role"),
      supabaseAdmin
        .from("subscriptions")
        .select("user_id, status, tier_name, current_period_end"),
      supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);

    if (profilesRes.error) throw new Error(profilesRes.error.message);
    if (rolesRes.error) throw new Error(rolesRes.error.message);
    if (subsRes.error) throw new Error(subsRes.error.message);

    const emailMap = new Map<string, { email: string | null; created_at: string }>();
    for (const u of authRes.data?.users ?? []) {
      emailMap.set(u.id, { email: u.email ?? null, created_at: u.created_at });
    }

    const rolesByUser = new Map<string, string[]>();
    for (const r of rolesRes.data ?? []) {
      const arr = rolesByUser.get(r.user_id) ?? [];
      arr.push(r.role);
      rolesByUser.set(r.user_id, arr);
    }

    const subByUser = new Map<string, { status: string; tier_name: string | null }>();
    for (const s of subsRes.data ?? []) {
      if (s.status === "active" || !subByUser.has(s.user_id)) {
        subByUser.set(s.user_id, { status: s.status, tier_name: s.tier_name });
      }
    }

    const users = (profilesRes.data ?? []).map((p) => {
      const auth = emailMap.get(p.id);
      return {
        id: p.id,
        email: auth?.email ?? null,
        created_at: auth?.created_at ?? p.updated_at,
        full_name: p.full_name,
        marketing_consent: p.marketing_consent,
        roles: rolesByUser.get(p.id) ?? [],
        subscription: subByUser.get(p.id) ?? null,
      };
    });

    users.sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
    return { users };
  });

export const getAdminSubscriptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);

    const { data: subs, error } = await supabaseAdmin
      .from("subscriptions")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    // Enrich with email
    const userIds = Array.from(new Set((subs ?? []).map((s) => s.user_id)));
    const authRes = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const emailMap = new Map<string, string | null>();
    for (const u of authRes.data?.users ?? []) emailMap.set(u.id, u.email ?? null);

    // Fetch unit prices
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    const uniquePriceIds = Array.from(
      new Set((subs ?? []).map((s) => s.price_id).filter(Boolean) as string[]),
    );
    const priceMap = new Map<string, number>();
    await Promise.all(
      uniquePriceIds.map(async (pid) => {
        try {
          const p = await stripe.prices.retrieve(pid);
          priceMap.set(pid, p.unit_amount ?? 0);
        } catch {
          priceMap.set(pid, 0);
        }
      }),
    );

    const rows = (subs ?? []).map((s) => ({
      id: s.id,
      user_id: s.user_id,
      email: emailMap.get(s.user_id) ?? null,
      status: s.status,
      tier_name: s.tier_name,
      price_id: s.price_id,
      unit_amount_cents: s.price_id ? priceMap.get(s.price_id) ?? 0 : 0,
      current_period_end: s.current_period_end,
      stripe_customer_id: s.stripe_customer_id,
      stripe_subscription_id: s.stripe_subscription_id,
      created_at: s.created_at,
    }));

    void userIds;
    void STRIPE_TIERS;

    return { subscriptions: rows };
  });

export const setAdminRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ userId: z.string().uuid(), makeAdmin: z.boolean() }).parse(input),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    if (data.makeAdmin) {
      const { error } = await supabaseAdmin
        .from("user_roles")
        .insert({ user_id: data.userId, role: "admin" });
      if (error && !error.message.includes("duplicate")) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin
        .from("user_roles")
        .delete()
        .eq("user_id", data.userId)
        .eq("role", "admin");
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const promoteSelfIfFirstAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { count, error } = await supabaseAdmin
      .from("user_roles")
      .select("*", { count: "exact", head: true })
      .eq("role", "admin");
    if (error) throw new Error(error.message);
    if ((count ?? 0) > 0) return { promoted: false };
    const { error: insErr } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: context.userId, role: "admin" });
    if (insErr) throw new Error(insErr.message);
    return { promoted: true };
  });
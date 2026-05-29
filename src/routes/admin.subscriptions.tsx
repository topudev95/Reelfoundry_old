import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { getAdminSubscriptions } from "@/lib/admin.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DollarSign, TrendingUp, Users, Search } from "lucide-react";

export const Route = createFileRoute("/admin/subscriptions")({
  component: AdminSubscriptions,
});

const fmtMoney = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

function AdminSubscriptions() {
  const fn = useServerFn(getAdminSubscriptions);
  const [q, setQ] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "subscriptions"],
    queryFn: () => fn(),
  });

  const stats = useMemo(() => {
    if (!data) return null;
    const active = data.subscriptions.filter((s) => s.status === "active");
    const mrr = active.reduce((sum, s) => sum + s.unit_amount_cents, 0);
    return {
      total: data.subscriptions.length,
      active: active.length,
      mrr,
      arr: mrr * 12,
    };
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const term = q.trim().toLowerCase();
    if (!term) return data.subscriptions;
    return data.subscriptions.filter((s) =>
      [s.email, s.tier_name, s.status, s.stripe_customer_id, s.stripe_subscription_id]
        .filter(Boolean)
        .some((v) => (v as string).toLowerCase().includes(term)),
    );
  }, [data, q]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Subscriptions & revenue</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          All Stripe-backed subscriptions and their billing state.
        </p>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={DollarSign} label="MRR" value={fmtMoney(stats.mrr)} />
          <StatCard icon={TrendingUp} label="ARR" value={fmtMoney(stats.arr)} />
          <StatCard icon={Users} label="Active subs" value={stats.active.toLocaleString()} />
          <StatCard
            icon={Users}
            label="Total subs ever"
            value={stats.total.toLocaleString()}
          />
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">All subscriptions</CardTitle>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by email, tier, status…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-6 text-sm text-muted-foreground">Loading subscriptions…</p>
          ) : error ? (
            <p className="p-6 text-sm text-destructive">{(error as Error).message}</p>
          ) : filtered.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">No subscriptions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border/40 bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-6 py-3 text-left font-medium">Customer</th>
                    <th className="px-6 py-3 text-left font-medium">Tier</th>
                    <th className="px-6 py-3 text-left font-medium">Status</th>
                    <th className="px-6 py-3 text-right font-medium">Price</th>
                    <th className="px-6 py-3 text-left font-medium">Renews</th>
                    <th className="px-6 py-3 text-left font-medium">Started</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-muted/30">
                      <td className="px-6 py-4">
                        <div className="font-medium">{s.email ?? "—"}</div>
                        <div className="text-xs text-muted-foreground">
                          {s.stripe_customer_id ?? "—"}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="secondary">{s.tier_name ?? "—"}</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <Badge
                          variant={s.status === "active" ? "default" : "outline"}
                          className="capitalize"
                        >
                          {s.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right font-mono">
                        {fmtMoney(s.unit_amount_cents)}/mo
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {s.current_period_end
                          ? new Date(s.current_period_end).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {new Date(s.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold">{value}</div>
      </CardContent>
    </Card>
  );
}
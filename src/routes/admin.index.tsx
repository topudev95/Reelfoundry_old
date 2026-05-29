import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getAdminAnalytics } from "@/lib/admin.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
  BarChart,
} from "recharts";
import { Users, CreditCard, DollarSign, MessageSquare, TrendingUp, UserPlus } from "lucide-react";

export const Route = createFileRoute("/admin/")({
  component: AdminOverview,
});

const fmtMoney = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

function Stat({
  label,
  value,
  icon: Icon,
  hint,
}: {
  label: string;
  value: string;
  icon: any;
  hint?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold">{value}</div>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

function AdminOverview() {
  const fn = useServerFn(getAdminAnalytics);
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "analytics"],
    queryFn: () => fn(),
    refetchInterval: 60_000,
  });

  if (isLoading) return <p className="text-muted-foreground">Loading analytics…</p>;
  if (error) return <p className="text-destructive">Couldn't load analytics: {(error as Error).message}</p>;
  if (!data) return null;

  const { totals, tierCounts, timeseries } = data;
  const tierData = Object.entries(tierCounts).map(([name, count]) => ({ name, count }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Real-time view of users, subscriptions, and revenue.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total users" value={totals.users.toLocaleString()} icon={Users} />
        <Stat
          label="Active subscribers"
          value={totals.activeSubs.toLocaleString()}
          icon={CreditCard}
          hint={`${totals.totalSubs} total subs ever`}
        />
        <Stat label="MRR" value={fmtMoney(totals.mrrCents)} icon={DollarSign} hint={`ARR ${fmtMoney(totals.arrCents)}`} />
        <Stat
          label="Leads"
          value={totals.leads.toLocaleString()}
          icon={UserPlus}
          hint={`${totals.newMessages} new messages`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-primary" />
              Signups (last 30 days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeseries}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--muted-foreground)" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="var(--muted-foreground)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                  <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} className="text-xs" />
                  <YAxis allowDecimals={false} className="text-xs" />
                  <Tooltip
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Area type="monotone" dataKey="signups" stroke="var(--primary)" fill="url(#g1)" />
                  <Area
                    type="monotone"
                    dataKey="leads"
                    stroke="var(--muted-foreground)"
                    fill="url(#g2)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="h-4 w-4 text-primary" />
              Active by tier
            </CardTitle>
          </CardHeader>
          <CardContent>
            {tierData.length === 0 ? (
              <p className="text-sm text-muted-foreground">No active subscriptions yet.</p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={tierData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                    <XAxis dataKey="name" className="text-xs" />
                    <YAxis allowDecimals={false} className="text-xs" />
                    <Tooltip
                      contentStyle={{
                        background: "var(--card)",
                        border: "1px solid var(--border)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="count" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-4 w-4 text-primary" />
            Engagement
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Total messages</p>
            <p className="mt-1 text-xl font-semibold">{totals.messages}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">New messages</p>
            <p className="mt-1 text-xl font-semibold">{totals.newMessages}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Conversion (subs / users)</p>
            <p className="mt-1 text-xl font-semibold">
              {totals.users > 0
                ? `${((totals.activeSubs / totals.users) * 100).toFixed(1)}%`
                : "—"}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
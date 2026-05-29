import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { getAdminUsers, setAdminRole } from "@/lib/admin.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Search } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsers,
});

function AdminUsers() {
  const fn = useServerFn(getAdminUsers);
  const setRole = useServerFn(setAdminRole);
  const qc = useQueryClient();
  const [q, setQ] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => fn(),
  });

  const mutation = useMutation({
    mutationFn: (v: { userId: string; makeAdmin: boolean }) =>
      setRole({ data: v }),
    onSuccess: (_d, v) => {
      toast.success(v.makeAdmin ? "Granted admin" : "Revoked admin");
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    if (!data) return [];
    const term = q.trim().toLowerCase();
    if (!term) return data.users;
    return data.users.filter((u) =>
      [u.email, u.full_name, u.subscription?.tier_name]
        .filter(Boolean)
        .some((s) => (s as string).toLowerCase().includes(term)),
    );
  }, [data, q]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage accounts, roles, and subscription state.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">
            All users {data ? `(${data.users.length})` : ""}
          </CardTitle>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by email, name, tier…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-6 text-sm text-muted-foreground">Loading users…</p>
          ) : error ? (
            <p className="p-6 text-sm text-destructive">{(error as Error).message}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border/40 bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-6 py-3 text-left font-medium">User</th>
                    <th className="px-6 py-3 text-left font-medium">Joined</th>
                    <th className="px-6 py-3 text-left font-medium">Subscription</th>
                    <th className="px-6 py-3 text-left font-medium">Marketing</th>
                    <th className="px-6 py-3 text-left font-medium">Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-muted-foreground">
                        No users match.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((u) => {
                      const isAdmin = u.roles.includes("admin");
                      return (
                        <tr key={u.id} className="hover:bg-muted/30">
                          <td className="px-6 py-4">
                            <div className="font-medium">{u.full_name ?? "—"}</div>
                            <div className="text-xs text-muted-foreground">{u.email ?? "—"}</div>
                          </td>
                          <td className="px-6 py-4 text-muted-foreground">
                            {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                          </td>
                          <td className="px-6 py-4">
                            {u.subscription ? (
                              <div className="flex flex-col gap-1">
                                <Badge
                                  variant={u.subscription.status === "active" ? "default" : "secondary"}
                                  className="w-fit capitalize"
                                >
                                  {u.subscription.tier_name ?? "—"}
                                </Badge>
                                <span className="text-xs text-muted-foreground capitalize">
                                  {u.subscription.status}
                                </span>
                              </div>
                            ) : (
                              <Badge variant="outline">Lead</Badge>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            {u.marketing_consent ? (
                              <Badge variant="secondary">Opted in</Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">No</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={isAdmin}
                                disabled={mutation.isPending}
                                onCheckedChange={(c) =>
                                  mutation.mutate({ userId: u.id, makeAdmin: c })
                                }
                              />
                              {isAdmin && <Badge>Admin</Badge>}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
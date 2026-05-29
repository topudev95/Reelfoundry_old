import { createFileRoute, Link, Outlet, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { checkIsAdmin, promoteSelfIfFirstAdmin } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { BarChart3, Users, CreditCard, ShieldCheck, LogOut, Sparkles, Tag } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});

const nav = [
  { to: "/admin", label: "Overview", icon: BarChart3, exact: true },
  { to: "/admin/users", label: "Users", icon: Users, exact: false },
  { to: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard, exact: false },
  { to: "/admin/tiers", label: "Pricing Tiers", icon: Tag, exact: false },
];

function AdminLayout() {
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const check = useServerFn(checkIsAdmin);
  const promote = useServerFn(promoteSelfIfFirstAdmin);
  const [state, setState] = useState<"loading" | "admin" | "denied">("loading");

  useEffect(() => {
    (async () => {
      try {
        const r = await check();
        if (r.isAdmin) return setState("admin");
        // Bootstrap: if no admins exist, promote this user
        const p = await promote();
        if (p.promoted) {
          toast.success("You've been set as the first admin.");
          setState("admin");
        } else {
          setState("denied");
        }
      } catch {
        setState("denied");
      }
    })();
  }, [check, promote]);

  if (state === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        Loading admin…
      </div>
    );
  }

  if (state === "denied") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <ShieldCheck className="h-10 w-10 text-muted-foreground" />
        <h1 className="text-xl font-semibold">Admin access required</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Your account doesn't have admin permissions. Contact an existing admin to grant access.
        </p>
        <Button onClick={() => router.navigate({ to: "/" })}>Go home</Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-60 shrink-0 border-r border-border/40 bg-card/30 md:flex md:flex-col">
        <div className="flex h-16 items-center gap-2 border-b border-border/40 px-5 font-semibold">
          <Sparkles className="h-5 w-5 text-primary" />
          Admin
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {nav.map((item) => {
            const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2 border-t border-border/40 p-3">
          <Button
            variant="outline"
            className="w-full justify-start"
            onClick={async () => {
              await supabase.auth.signOut();
              router.navigate({ to: "/" });
            }}
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border/40 px-6">
          <div className="flex items-center gap-3 md:hidden">
            <Sparkles className="h-5 w-5 text-primary" />
            <span className="font-semibold">Admin</span>
          </div>
          <nav className="flex items-center gap-1 md:hidden">
            {nav.map((item) => {
              const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "rounded-md px-2 py-1 text-xs",
                    active ? "bg-primary/10 text-primary" : "text-muted-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="hidden md:block" />
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
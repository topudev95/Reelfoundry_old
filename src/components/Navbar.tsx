import { Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Play, Crown, UserCheck, Shield } from "lucide-react";

type Props = {
  onSignUp: () => void;
  onLogin: () => void;
};

export function Navbar({ onSignUp, onLogin }: Props) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [isPaid, setIsPaid] = useState<boolean | null>(null);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setIsPaid(null);
      setRole(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data: subData } = await supabase
        .from("subscriptions")
        .select("status")
        .eq("user_id", user.id)
        .eq("status", "active")
        .limit(1);
      if (!cancelled) setIsPaid((subData?.length ?? 0) > 0);

      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!cancelled) setRole(roleData?.role ?? "user");
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/40 bg-background/80 backdrop-blur">
      <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 font-bold">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Play className="h-4 w-4 fill-current" />
          </span>
          <span>Reel<span className="text-primary">Foundry</span></span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <a href="#pricing" className="hover:text-foreground">Pricing</a>
          <a href="#contact" className="hover:text-foreground">Contact</a>
          <Link to="/unsubscribe" className="hover:text-foreground">Unsubscribe</Link>
        </nav>
        <div className="flex items-center gap-2">
          {loading ? null : user ? (
            <>
              {isPaid !== null && (
                isPaid ? (
                  <Badge className="gap-1 bg-primary text-primary-foreground">
                    <Crown className="h-3 w-3" /> Paid Subscriber
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="gap-1">
                    <UserCheck className="h-3 w-3" /> Lead
                  </Badge>
                )
              )}
              {role && (
                <Badge
                  variant={role === "admin" ? "destructive" : "outline"}
                  className="gap-1 capitalize"
                >
                  {role === "admin" && <Shield className="h-3 w-3" />}
                  {role}
                </Badge>
              )}
              <Button variant="ghost" onClick={() => router.navigate({ to: role === "admin" ? "/admin" : "/dashboard" })}>
                Dashboard
              </Button>
              <Button
                variant="outline"
                onClick={async () => {
                  await supabase.auth.signOut();
                  router.navigate({ to: "/" });
                }}
              >
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={onLogin}>Login</Button>
              <Button onClick={onSignUp}>Sign up</Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
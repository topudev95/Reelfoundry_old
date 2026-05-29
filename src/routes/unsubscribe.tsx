import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { unsubscribeSchema } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/unsubscribe")({
  component: Unsubscribe,
});

function Unsubscribe() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = unsubscribeSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid email");
      return;
    }
    setError(null);
    setLoading(true);
    const { error: rpcError } = await supabase.rpc("unsubscribe_email", { p_email: parsed.data.email });
    setLoading(false);
    if (rpcError) {
      toast.error("Something went wrong. Please try again.");
      return;
    }
    setDone(true);
    toast.success("You've been unsubscribed.");
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/40">
        <div className="container mx-auto flex h-16 max-w-5xl items-center px-4">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <Sparkles className="h-5 w-5 text-primary" />
            Reel Foundry
          </Link>
        </div>
      </header>
      <main className="container mx-auto max-w-md px-4 py-20">
        <h1 className="text-3xl font-semibold tracking-tight">Unsubscribe</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter your email to be removed from our marketing list.
        </p>

        {done ? (
          <div className="mt-8 rounded-xl border border-border/60 bg-card p-6 text-sm">
            You've been removed from our marketing list. You can{" "}
            <Link to="/" className="text-primary underline">return home</Link>.
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            <div>
              <Label htmlFor="u-email">Email</Label>
              <Input
                id="u-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Submitting..." : "Unsubscribe"}
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}
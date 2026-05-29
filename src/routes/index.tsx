import { createFileRoute, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Pricing } from "@/components/Pricing";
import { ContactSection } from "@/components/ContactSection";
import { AuthModal } from "@/components/AuthModal";

export const Route = createFileRoute("/")({
  component: Index,
  validateSearch: (s: Record<string, unknown>) => ({
    checkout: typeof s.checkout === "string" ? s.checkout : undefined,
  }),
});

function Index() {
  const search = useSearch({ from: "/" });
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"signup" | "login">("signup");

  useEffect(() => {
    if (search.checkout === "cancelled") {
      toast.info("Checkout cancelled — your card was not charged.");
    }
  }, [search.checkout]);

  function openSignUp() {
    setAuthTab("signup");
    setAuthOpen(true);
  }
  function openLogin() {
    setAuthTab("login");
    setAuthOpen(true);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar onSignUp={openSignUp} onLogin={openLogin} />
      <main>
        <Hero onSignUp={openSignUp} />
        <Pricing onChoose={() => openSignUp()} />
        <ContactSection />
      </main>
      <footer className="border-t border-border/40 py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Reel Foundry
      </footer>
      <AuthModal open={authOpen} onOpenChange={setAuthOpen} defaultTab={authTab} key={authTab} />
    </div>
  );
}

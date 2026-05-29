import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { contactSchema, leadSchema } from "@/lib/schemas";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { CheckCircle2 } from "lucide-react";
import { Link } from "@tanstack/react-router";

export function ContactSection() {
  const { user } = useAuth();
  const [contact, setContact] = useState({ name: "", email: "", message: "" });
  const [contactErrors, setContactErrors] = useState<Record<string, string>>({});
  const [contactLoading, setContactLoading] = useState(false);
  const [contactSent, setContactSent] = useState(false);

  const [lead, setLead] = useState({ fullName: "", email: "" });
  const [leadErrors, setLeadErrors] = useState<Record<string, string>>({});
  const [leadLoading, setLeadLoading] = useState(false);

  async function submitContact(e: React.FormEvent) {
    e.preventDefault();
    const parsed = contactSchema.safeParse(contact);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => (errs[i.path[0] as string] = i.message));
      setContactErrors(errs);
      return;
    }
    setContactErrors({});
    setContactLoading(true);
    const { error } = await supabase.from("contact_messages").insert({
      name: parsed.data.name,
      email: parsed.data.email,
      message: parsed.data.message,
      user_id: user?.id ?? null,
    });
    setContactLoading(false);
    if (error) {
      toast.error("Couldn't send message. Please try again.");
      return;
    }
    toast.success("Message sent — we'll be in touch.");
    setContact({ name: "", email: "", message: "" });
    setContactSent(true);
  }

  async function submitLead(e: React.FormEvent) {
    e.preventDefault();
    const parsed = leadSchema.safeParse(lead);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => (errs[i.path[0] as string] = i.message));
      setLeadErrors(errs);
      return;
    }
    setLeadErrors({});
    setLeadLoading(true);
    const { error } = await supabase.from("leads").insert({
      email: parsed.data.email,
      full_name: parsed.data.fullName || null,
      source: "landing_lead_form",
    });
    setLeadLoading(false);
    if (error) {
      toast.error("Couldn't save. Please try again.");
      return;
    }
    toast.success("You're on the list.");
    setLead({ fullName: "", email: "" });
  }

  return (
    <section id="contact" className="py-24">
      <div className="container mx-auto grid max-w-6xl gap-12 px-4 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Get in touch</h2>
          <p className="mt-3 text-muted-foreground">
            Questions about the tiers, custom scopes, or just want to chat? Send us a note.
          </p>
          <form onSubmit={submitContact} className="mt-8 space-y-4" noValidate>
            {contactSent && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <p className="font-medium text-foreground">Thanks — your message is in.</p>
                  <p className="mt-1 text-muted-foreground">
                    We'll reply to the email you provided.{" "}
                    {user ? (
                      <Link to="/dashboard" className="text-primary underline">
                        View your submitted messages
                      </Link>
                    ) : (
                      "Sign in to track your conversation history."
                    )}
                  </p>
                  <button
                    type="button"
                    className="mt-2 text-xs text-muted-foreground underline hover:text-foreground"
                    onClick={() => setContactSent(false)}
                  >
                    Send another message
                  </button>
                </div>
              </div>
            )}
            <div>
              <Label htmlFor="c-name">Name</Label>
              <Input
                id="c-name"
                value={contact.name}
                onChange={(e) => setContact({ ...contact, name: e.target.value })}
              />
              {contactErrors.name && <p className="mt-1 text-xs text-destructive">{contactErrors.name}</p>}
            </div>
            <div>
              <Label htmlFor="c-email">Email</Label>
              <Input
                id="c-email"
                type="email"
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
              />
              {contactErrors.email && <p className="mt-1 text-xs text-destructive">{contactErrors.email}</p>}
            </div>
            <div>
              <Label htmlFor="c-message">Message</Label>
              <Textarea
                id="c-message"
                rows={5}
                value={contact.message}
                onChange={(e) => setContact({ ...contact, message: e.target.value })}
              />
              {contactErrors.message && <p className="mt-1 text-xs text-destructive">{contactErrors.message}</p>}
            </div>
            <Button type="submit" disabled={contactLoading}>
              {contactLoading ? "Sending..." : "Send message"}
            </Button>
          </form>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-8">
          <h3 className="text-xl font-semibold">Not ready yet?</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Drop your email and we'll keep you in the loop. No account needed.
          </p>
          <form onSubmit={submitLead} className="mt-6 space-y-4" noValidate>
            <div>
              <Label htmlFor="l-name">Name (optional)</Label>
              <Input
                id="l-name"
                value={lead.fullName}
                onChange={(e) => setLead({ ...lead, fullName: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="l-email">Email</Label>
              <Input
                id="l-email"
                type="email"
                value={lead.email}
                onChange={(e) => setLead({ ...lead, email: e.target.value })}
              />
              {leadErrors.email && <p className="mt-1 text-xs text-destructive">{leadErrors.email}</p>}
            </div>
            <Button type="submit" variant="outline" className="w-full" disabled={leadLoading}>
              {leadLoading ? "Adding..." : "Keep me posted"}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
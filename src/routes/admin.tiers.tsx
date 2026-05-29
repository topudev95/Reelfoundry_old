import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  listAllTiers,
  createTier,
  updateTier,
  deleteTier,
  type AdminTier,
} from "@/lib/tiers.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pencil, Plus, Trash2 } from "lucide-react";

export const Route = createFileRoute("/admin/tiers")({
  component: AdminTiersPage,
});

type FormState = {
  name: string;
  price_dollars: string;
  currency: string;
  description: string;
  features: string;
  featured: boolean;
  sort_order: string;
  active: boolean;
  stripe_price_id: string;
  stripe_product_id: string;
};

const emptyForm: FormState = {
  name: "",
  price_dollars: "0",
  currency: "usd",
  description: "",
  features: "",
  featured: false,
  sort_order: "0",
  active: true,
  stripe_price_id: "",
  stripe_product_id: "",
};

function tierToForm(t: AdminTier): FormState {
  return {
    name: t.name,
    price_dollars: (t.price_cents / 100).toString(),
    currency: t.currency,
    description: t.description ?? "",
    features: t.features.join("\n"),
    featured: t.featured,
    sort_order: t.sort_order.toString(),
    active: t.active,
    stripe_price_id: t.stripe_price_id ?? "",
    stripe_product_id: t.stripe_product_id ?? "",
  };
}

function formToPayload(f: FormState) {
  const price = Math.round(parseFloat(f.price_dollars || "0") * 100);
  const sort = parseInt(f.sort_order || "0", 10);
  return {
    name: f.name.trim(),
    price_cents: Number.isFinite(price) ? price : 0,
    currency: f.currency.trim().toLowerCase() || "usd",
    description: f.description.trim() ? f.description.trim() : null,
    features: f.features
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    featured: f.featured,
    sort_order: Number.isFinite(sort) ? sort : 0,
    active: f.active,
    stripe_price_id: f.stripe_price_id.trim() ? f.stripe_price_id.trim() : null,
    stripe_product_id: f.stripe_product_id.trim() ? f.stripe_product_id.trim() : null,
  };
}

function AdminTiersPage() {
  const list = useServerFn(listAllTiers);
  const create = useServerFn(createTier);
  const update = useServerFn(updateTier);
  const remove = useServerFn(deleteTier);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "tiers"],
    queryFn: () => list(),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin", "tiers"] });
    qc.invalidateQueries({ queryKey: ["pricing-tiers"] });
  };

  const createMut = useMutation({
    mutationFn: (payload: ReturnType<typeof formToPayload>) => create({ data: payload }),
    onSuccess: () => {
      toast.success("Tier created");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: ReturnType<typeof formToPayload> }) =>
      update({ data: { id, patch } }),
    onSuccess: () => {
      toast.success("Tier updated");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("Tier deleted");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTier | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Pricing Tiers</h1>
          <p className="text-sm text-muted-foreground">
            Manage the tiers shown on your pricing page.
          </p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> New tier
            </Button>
          </DialogTrigger>
          <TierFormDialog
            title="Create tier"
            initial={emptyForm}
            submitting={createMut.isPending}
            onSubmit={async (form) => {
              await createMut.mutateAsync(formToPayload(form));
              setCreateOpen(false);
            }}
          />
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All tiers</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : !data || data.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tiers yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{t.name}</span>
                        {t.featured && <Badge variant="secondary">Featured</Badge>}
                      </div>
                      {t.description && (
                        <div className="text-xs text-muted-foreground line-clamp-1">
                          {t.description}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {new Intl.NumberFormat("en-US", {
                        style: "currency",
                        currency: (t.currency || "usd").toUpperCase(),
                      }).format(t.price_cents / 100)}
                    </TableCell>
                    <TableCell>{t.sort_order}</TableCell>
                    <TableCell>
                      <Badge variant={t.active ? "default" : "outline"}>
                        {t.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Dialog
                          open={editing?.id === t.id}
                          onOpenChange={(open) => setEditing(open ? t : null)}
                        >
                          <DialogTrigger asChild>
                            <Button size="sm" variant="outline">
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          {editing?.id === t.id && (
                            <TierFormDialog
                              title={`Edit ${t.name}`}
                              initial={tierToForm(t)}
                              submitting={updateMut.isPending}
                              onSubmit={async (form) => {
                                await updateMut.mutateAsync({
                                  id: t.id,
                                  patch: formToPayload(form),
                                });
                                setEditing(null);
                              }}
                            />
                          )}
                        </Dialog>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete {t.name}?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently remove the tier. This action cannot be
                                undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteMut.mutate(t.id)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function TierFormDialog({
  title,
  initial,
  submitting,
  onSubmit,
}: {
  title: string;
  initial: FormState;
  submitting: boolean;
  onSubmit: (form: FormState) => Promise<void> | void;
}) {
  const [form, setForm] = useState<FormState>(initial);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      <div className="grid gap-4 py-2">
        <div className="grid gap-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="Starter"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="price">Price</Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              min="0"
              value={form.price_dollars}
              onChange={(e) => set("price_dollars", e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="currency">Currency</Label>
            <Input
              id="currency"
              value={form.currency}
              onChange={(e) => set("currency", e.target.value)}
              placeholder="usd"
            />
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={2}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="features">Features (one per line)</Label>
          <Textarea
            id="features"
            value={form.features}
            onChange={(e) => set("features", e.target.value)}
            rows={5}
            placeholder={"Unlimited projects\nPriority support"}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="sort">Sort order</Label>
            <Input
              id="sort"
              type="number"
              value={form.sort_order}
              onChange={(e) => set("sort_order", e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-3 pt-6">
            <label className="flex items-center justify-between gap-2 text-sm">
              <span>Featured</span>
              <Switch
                checked={form.featured}
                onCheckedChange={(v) => set("featured", v)}
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-sm">
              <span>Active</span>
              <Switch
                checked={form.active}
                onCheckedChange={(v) => set("active", v)}
              />
            </label>
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="stripe_price_id">Stripe price ID (optional)</Label>
          <Input
            id="stripe_price_id"
            value={form.stripe_price_id}
            onChange={(e) => set("stripe_price_id", e.target.value)}
            placeholder="price_..."
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="stripe_product_id">Stripe product ID (optional)</Label>
          <Input
            id="stripe_product_id"
            value={form.stripe_product_id}
            onChange={(e) => set("stripe_product_id", e.target.value)}
            placeholder="prod_..."
          />
        </div>
      </div>
      <DialogFooter>
        <Button disabled={submitting || !form.name.trim()} onClick={() => onSubmit(form)}>
          {submitting ? "Saving…" : "Save"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
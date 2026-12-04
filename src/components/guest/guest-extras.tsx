"use client";

import { Check, Clock, Loader2, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { GuideStay } from "@/lib/domain/guide";
import { guestDictionary } from "@/lib/i18n/guest-dictionary";
import { cn } from "@/lib/utils";
import { useGuest } from "./guest-context";

type Extra = { id: string; title: string; description: string; price: string | null };

/** Extras for the stay (late checkout, firewood …): one tap to ask, the host answers. */
export function GuestExtras({ extras, stay }: { extras: Extra[]; stay?: GuideStay }) {
  const { slug, stayToken, locale, preview } = useGuest();
  const t = guestDictionary(locale);
  const [open, setOpen] = useState<Extra | null>(null);
  const [name, setName] = useState(stay?.guestName ?? "");
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "failed">("idle");
  const [sent, setSent] = useState<{ id: string; title: string }[]>([]);
  const requests = [
    ...(stay?.requests ?? []).map((r) => ({ id: r.id, extraId: r.extraId, title: r.title, status: r.status })),
    ...sent.map((s) => ({ id: `new-${s.id}`, extraId: s.id, title: s.title, status: "pending" as const })),
  ];

  const submit = async () => {
    if (!open) return;
    setState("sending");
    const ok =
      preview ||
      (await fetch(`/api/guest/${slug}/extras`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          extraId: open.id,
          stayToken,
          name: name || undefined,
          contact: contact || undefined,
          message: note || undefined,
        }),
      })
        .then((r) => r.ok)
        .catch(() => false));
    if (!ok) {
      setState("failed");
      return;
    }
    setSent((prev) => [...prev, { id: open.id, title: open.title }]);
    setOpen(null);
    setNote("");
    setState("idle");
  };

  const statusIcon = { pending: Clock, approved: Check, declined: X } as const;
  const statusLabel = { pending: t.statusPending, approved: t.statusApproved, declined: t.statusDeclined } as const;
  const statusTone = {
    pending: "bg-warning-soft text-warning",
    approved: "bg-success-soft text-success",
    declined: "bg-surface-sunken text-fg-muted",
  } as const;

  return (
    <section aria-labelledby="extras-title" className="mt-12">
      <h2 id="extras-title" className="font-display-tight border-b border-fg pb-2 text-2xl text-fg">
        {t.extrasTitle}
      </h2>
      <p className="mt-3 text-sm text-fg-muted">{t.extrasHint}</p>

      {requests.length > 0 && (
        <div className="mt-4 rounded-lg border border-border bg-surface p-4">
          <p className="text-sm font-medium text-fg">{t.yourRequests}</p>
          <ul className="mt-2 grid gap-1.5">
            {requests.map((r) => {
              const Icon = statusIcon[r.status];
              const shown = extras.find((e) => e.id === r.extraId)?.title ?? r.title;
              return (
                <li key={r.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-fg">{shown}</span>
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", statusTone[r.status])}>
                    <Icon className="size-3" aria-hidden="true" /> {statusLabel[r.status]}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {extras.map((e) => (
          <li key={e.id} className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
            <div className="flex-1">
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-medium text-fg">{e.title}</span>
                {e.price && <span className="shrink-0 text-sm text-fg-muted">{e.price}</span>}
              </p>
              {e.description && <p className="mt-1 text-sm text-fg-muted">{e.description}</p>}
            </div>
            <div>
              <Button variant="outline" size="sm" onClick={() => setOpen(e)}>
                <ShoppingBag aria-hidden="true" /> {t.extraRequest}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent className="bg-bg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-normal">{open?.title}</DialogTitle>
            {open?.price && <DialogDescription>{open.price}</DialogDescription>}
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            {!stayToken && (
              <>
                <div className="grid gap-1.5">
                  <Label htmlFor="extra-name">{t.yourName}</Label>
                  <Input id="extra-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="extra-contact">{t.contactLabel}</Label>
                  <Input
                    id="extra-contact"
                    required
                    minLength={5}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    maxLength={200}
                    autoComplete="email"
                    aria-describedby="extra-contact-hint"
                  />
                  <p id="extra-contact-hint" className="text-sm text-fg-subtle">
                    {t.contactHint}
                  </p>
                </div>
              </>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="extra-note">{t.extraNote}</Label>
              <Textarea id="extra-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={3} />
            </div>
            {state === "failed" && (
              <p role="alert" className="text-sm text-danger">
                {t.sendFailed}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(null)}>
                {t.cancel}
              </Button>
              <Button type="submit" disabled={state === "sending"}>
                {state === "sending" && <Loader2 className="animate-spin" aria-hidden="true" />}
                {t.extraRequest}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {sent.length > 0 && (
        <p role="status" className="sr-only">
          {t.extraSent}
        </p>
      )}
    </section>
  );
}

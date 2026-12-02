"use client";

import { Check, EyeOff, Loader2, Pencil, X } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { type EditableItem, ItemEditor } from "@/components/knowledge/item-editor";
import { Button } from "@/components/ui/button";
import { acceptSuggestions, dismissSuggestions } from "@/lib/actions/knowledge";
import { CATEGORY_META, HOST_CATEGORY_ORDER } from "@/lib/domain/categories";

export type Suggestion = EditableItem & { id: string };

export function SuggestionReview({ propertyId, suggestions }: { propertyId: string; suggestions: Suggestion[] }) {
  const [editing, setEditing] = useState<Suggestion | null>(null);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  const run = (ids: string[], action: "accept" | "dismiss") => {
    setBusyIds((prev) => new Set([...prev, ...ids]));
    startTransition(async () => {
      const result =
        action === "accept" ? await acceptSuggestions(propertyId, ids) : await dismissSuggestions(propertyId, ids);
      setBusyIds((prev) => {
        const next = new Set(prev);
        for (const id of ids) next.delete(id);
        return next;
      });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      if (ids.length > 1) {
        toast.success(action === "accept" ? `${ids.length} punkter lagt til i guiden` : "Forslagene er forkastet");
      }
    });
  };

  if (suggestions.length === 0) return null;
  const allIds = suggestions.map((s) => s.id);

  return (
    <section id="review" aria-labelledby="review-heading" className="scroll-mt-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h2 id="review-heading" className="font-display-tight text-2xl text-fg">
            Se over forslagene
          </h2>
          <p className="mt-1 text-sm text-fg-muted">
            {suggestions.length} forslag. Godkjente punkter blir en del av guiden og brukes av assistenten.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" disabled={pending} onClick={() => run(allIds, "dismiss")}>
            Forkast alle
          </Button>
          <Button disabled={pending} onClick={() => run(allIds, "accept")}>
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Godkjenn alle
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-8">
        {HOST_CATEGORY_ORDER.map((category) => {
          const list = suggestions.filter((s) => s.category === category);
          if (list.length === 0) return null;
          return (
            <div key={category}>
              <h3 className="eyebrow">{CATEGORY_META[category].label}</h3>
              <ul className="mt-2 grid gap-2">
                {list.map((s) => {
                  const busy = busyIds.has(s.id);
                  return (
                    <li
                      key={s.id}
                      aria-busy={busy}
                      className="rounded-lg border border-border bg-surface p-4 transition-opacity transition-base aria-busy:opacity-50"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 basis-64">
                          <p className="flex flex-wrap items-center gap-2 font-medium text-fg">
                            {s.title}
                            {s.visibility === "private" && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-surface-sunken px-1.5 py-0.5 text-xs font-medium text-fg-muted">
                                <EyeOff className="size-3" aria-hidden="true" /> Privat
                              </span>
                            )}
                          </p>
                          <p className="mt-1 line-clamp-4 text-sm whitespace-pre-line text-fg-muted">{s.body}</p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <Button variant="ghost" size="sm" disabled={busy} onClick={() => run([s.id], "dismiss")}>
                            <X aria-hidden="true" /> Forkast
                          </Button>
                          <Button variant="outline" size="sm" disabled={busy} onClick={() => setEditing(s)}>
                            <Pencil aria-hidden="true" /> Rediger
                          </Button>
                          <Button size="sm" disabled={busy} onClick={() => run([s.id], "accept")}>
                            <Check aria-hidden="true" /> Godkjenn
                          </Button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <ItemEditor
        propertyId={propertyId}
        item={editing}
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      />
    </section>
  );
}

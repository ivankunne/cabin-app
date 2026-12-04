"use client";

import { Loader2, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { describedBy, Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { deleteExtra, saveExtra } from "@/lib/actions/extras";

type Extra = { id: string; title: string; description: string; price_text: string | null; active: boolean };
type Draft = { id?: string; title: string; description: string; price: string; active: boolean };

/** Ideas to start from — every place has a few of these. */
const IDEAS: Omit<Draft, "active">[] = [
  { title: "Sen utsjekk", description: "Bli til kl. 14 på avreisedagen, hvis ingen kommer etter dere.", price: "300 kr" },
  { title: "Tidlig innsjekk", description: "Kom fra kl. 12, hvis stedet er klart.", price: "300 kr" },
  { title: "Ved til peisen", description: "En ekstra sekk med ved og opptenning ligger klar når dere kommer.", price: "150 kr" },
  { title: "Sengetøy og håndklær", description: "Rent sengetøy og håndklær til alle, ferdig oppredd.", price: "200 kr per person" },
  { title: "Sluttvask", description: "Vi tar vasken – dere trenger bare å rydde og ta ut søppel.", price: "1 200 kr" },
  { title: "Hund eller katt", description: "Ta med kjæledyret. Vi legger frem matskål og teppe.", price: "250 kr" },
];

export function ExtrasManager({ propertyId, extras }: { propertyId: string; extras: Extra[] }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const ideas = IDEAS.filter((i) => !extras.some((e) => e.title.toLowerCase() === i.title.toLowerCase()));

  const save = (d: Draft) =>
    startTransition(async () => {
      const result = await saveExtra(propertyId, { ...d, price: d.price });
      if (!result.ok) {
        setErrors(result.fieldErrors ?? { _form: result.message });
        return;
      }
      setDraft(null);
      setErrors({});
      toast.success(d.id ? "Lagret" : `«${d.title}» vises nå i guiden`);
    });

  return (
    <div className="grid gap-4">
      {extras.length > 0 && (
        <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
          {extras.map((e) => (
            <li key={e.id} className="flex items-start gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-fg">
                  {e.title}
                  {e.price_text && <span className="ml-2 text-sm font-normal text-fg-muted">{e.price_text}</span>}
                </p>
                {e.description && <p className="mt-0.5 line-clamp-2 text-sm text-fg-muted">{e.description}</p>}
              </div>
              <label className="flex items-center gap-2 pt-0.5 text-sm text-fg-muted">
                <Switch
                  checked={e.active}
                  disabled={pending}
                  onCheckedChange={(active) =>
                    save({ id: e.id, title: e.title, description: e.description, price: e.price_text ?? "", active })
                  }
                  aria-label={`Vis «${e.title}» i guiden`}
                />
                <span className="hidden sm:inline">{e.active ? "Vises" : "Skjult"}</span>
              </label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Valg for ${e.title}`}>
                    <MoreHorizontal aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onSelect={() =>
                      setDraft({ id: e.id, title: e.title, description: e.description, price: e.price_text ?? "", active: e.active })
                    }
                  >
                    <Pencil aria-hidden="true" /> Rediger
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() =>
                      startTransition(async () => {
                        const result = await deleteExtra(e.id);
                        if (!result.ok) toast.error(result.message);
                      })
                    }
                  >
                    <Trash2 aria-hidden="true" /> Slett
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => setDraft({ title: "", description: "", price: "", active: true })}>
          <Plus aria-hidden="true" /> Nytt tillegg
        </Button>
        {ideas.slice(0, 6).map((idea) => (
          <button
            key={idea.title}
            type="button"
            onClick={() => setDraft({ ...idea, active: true })}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-dashed border-border-strong px-3 text-sm text-fg transition-fast transition-colors hover:border-brand hover:text-brand"
          >
            <Plus className="size-3.5" aria-hidden="true" /> {idea.title}
          </button>
        ))}
      </div>

      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Rediger tillegg" : "Nytt tillegg"}</DialogTitle>
            <DialogDescription>Gjestene ser dette i guiden og kan be om det. Du godtar eller avslår hver forespørsel.</DialogDescription>
          </DialogHeader>
          {draft && (
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                save(draft);
              }}
            >
              <Field id="extra-title" label="Navn" error={errors.title}>
                <Input
                  id="extra-title"
                  value={draft.title}
                  maxLength={120}
                  autoFocus
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={describedBy("extra-title", { error: errors.title })}
                />
              </Field>
              <Field id="extra-description" label="Beskrivelse" optional error={errors.description}>
                <Textarea
                  id="extra-description"
                  value={draft.description}
                  rows={3}
                  maxLength={1000}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </Field>
              <Field id="extra-price" label="Pris" optional hint="Skriv slik du vil at gjestene ser det, f.eks. «300 kr» eller «Gratis»." error={errors.price}>
                <Input
                  id="extra-price"
                  value={draft.price}
                  maxLength={60}
                  onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                  aria-describedby={describedBy("extra-price", { hint: true, error: errors.price })}
                />
              </Field>
              {errors._form && (
                <p role="alert" className="text-sm font-medium text-danger">
                  {errors._form}
                </p>
              )}
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setDraft(null)}>
                  Avbryt
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
                  Lagre
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

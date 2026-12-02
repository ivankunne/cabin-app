"use client";

import { Eye, EyeOff, Languages, Loader2, Lock } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { describedBy, Field } from "@/components/form/field";
import { FormAlert } from "@/components/form/form-alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { saveKnowledgeItem } from "@/lib/actions/knowledge";
import {
  CATEGORY_META,
  HOST_CATEGORY_ORDER,
  type KnowledgeCategory,
  LOCAL_KINDS,
  LOCAL_KIND_KEYS,
  type LocalKind,
} from "@/lib/domain/categories";
import { cn } from "@/lib/utils";

export type EditableItem = {
  id?: string;
  category: KnowledgeCategory;
  title: string;
  body: string;
  visibility: "guest" | "private";
  status: "suggested" | "draft" | "published";
  is_featured: boolean;
  details: { kind?: string; url?: string | null; address?: string | null } | null;
  source?: "host" | "ai" | "import";
  source_excerpt?: string | null;
  translation?: { title: string; body: string; origin: "machine" | "host"; stale: boolean } | null;
};

type FormState = {
  category: KnowledgeCategory;
  title: string;
  body: string;
  visibility: "guest" | "private";
  isFeatured: boolean;
  localKind: LocalKind;
  url: string;
  address: string;
};

function toFormState(item: EditableItem | null, defaultCategory: KnowledgeCategory): FormState {
  const kind = item?.details?.kind;
  return {
    category: item?.category ?? defaultCategory,
    title: item?.title ?? "",
    body: item?.body ?? "",
    visibility: item?.visibility ?? (defaultCategory === "operations" ? "private" : "guest"),
    isFeatured: item?.is_featured ?? false,
    localKind: kind && (LOCAL_KIND_KEYS as string[]).includes(kind) ? (kind as LocalKind) : "other",
    url: item?.details?.url ?? "",
    address: item?.details?.address ?? "",
  };
}

export function ItemEditor({
  propertyId,
  item,
  defaultCategory = "home",
  open,
  onOpenChange,
  translationEnabled = false,
}: {
  propertyId: string;
  /** null = create new. */
  item: EditableItem | null;
  defaultCategory?: KnowledgeCategory;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Whether automatic (DeepL) translation is configured. */
  translationEnabled?: boolean;
}) {
  // Every close path (X, Escape, overlay, Cancel) is guarded against losing edits.
  const dirtyRef = useRef(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const requestClose = () => {
    if (dirtyRef.current) setConfirmDiscard(true);
    else onOpenChange(false);
  };
  const forceClose = () => {
    dirtyRef.current = false;
    setConfirmDiscard(false);
    onOpenChange(false);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
        <SheetContent className="w-full gap-0 bg-bg p-0 sm:max-w-xl" aria-describedby={undefined}>
          {open && (
            <EditorForm
              key={item?.id ?? "new"}
              propertyId={propertyId}
              item={item}
              defaultCategory={defaultCategory}
              dirtyRef={dirtyRef}
              translationEnabled={translationEnabled}
              onCancel={requestClose}
              onSaved={forceClose}
            />
          )}
        </SheetContent>
      </Sheet>
      <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Forkaste endringene?</AlertDialogTitle>
            <AlertDialogDescription>Du har endringer som ikke er lagret.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Fortsett å redigere</AlertDialogCancel>
            <AlertDialogAction onClick={forceClose}>Forkast</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function EditorForm({
  propertyId,
  item,
  defaultCategory,
  dirtyRef,
  translationEnabled,
  onCancel,
  onSaved,
}: {
  propertyId: string;
  item: EditableItem | null;
  defaultCategory: KnowledgeCategory;
  dirtyRef: React.RefObject<boolean>;
  translationEnabled: boolean;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const uid = useId();
  const initial = toFormState(item, defaultCategory);
  const [form, setForm] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const initialEnglish = { title: item?.translation?.title ?? "", body: item?.translation?.body ?? "" };
  const [english, setEnglish] = useState(initialEnglish);
  const englishTouched = english.title !== initialEnglish.title || english.body !== initialEnglish.body;

  const dirty = JSON.stringify(form) !== JSON.stringify(initial) || englishTouched;
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty, dirtyRef]);
  const isSuggestion = item?.status === "suggested";
  const isPrivateArea = form.category === "operations";
  const meta = CATEGORY_META[form.category];
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const save = (status: "draft" | "published") =>
    startTransition(async () => {
      setMessage(null);
      const result = await saveKnowledgeItem(
        {
        id: item?.id,
        propertyId,
        category: form.category,
        title: form.title,
        body: form.body,
        visibility: isPrivateArea ? "private" : form.visibility,
        status,
        isFeatured: form.isFeatured,
        details:
          form.category === "local" ? { kind: form.localKind, url: form.url, address: form.address } : {},
        },
        // Only send English when the host wrote or corrected it themselves.
        englishTouched && english.title.trim() ? english : undefined,
      );
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.message);
        return;
      }
      toast.success(
        isSuggestion ? "Forslaget er godkjent" : status === "published" ? "Lagret i guiden" : "Lagret som utkast",
      );
      onSaved();
    });

  return (
    <form
      className="flex h-full flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        save("published");
      }}
    >
      <SheetHeader className="border-b border-border-subtle px-6 py-5">
        <SheetTitle className="font-display-tight text-2xl font-normal">
          {isSuggestion ? "Se over forslaget" : item?.id ? "Rediger" : "Nytt punkt"}
        </SheetTitle>
        <SheetDescription>
          {isSuggestion
            ? "Juster teksten om nødvendig. Når du godkjenner, blir det en del av guiden."
            : meta.hint}
        </SheetDescription>
      </SheetHeader>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="grid gap-5">
          {message && <FormAlert>{message}</FormAlert>}

          {isSuggestion && item?.source_excerpt && (
            <figure className="rounded-md border-l-2 border-brand-muted bg-surface-sunken px-4 py-3">
              <figcaption className="eyebrow">Fra materialet ditt</figcaption>
              <blockquote className="mt-1 text-sm text-fg-muted italic">«{item.source_excerpt}»</blockquote>
            </figure>
          )}

          <Field id={`${uid}-category`} label="Del av guiden">
            <Select value={form.category} onValueChange={(v) => set("category", v as KnowledgeCategory)}>
              <SelectTrigger id={`${uid}-category`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {HOST_CATEGORY_ORDER.map((c) => (
                  <SelectItem key={c} value={c}>
                    {CATEGORY_META[c].label}
                    {c === "operations" && " (privat)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field id={`${uid}-title`} label="Tittel" error={errors.title}>
            <Input
              id={`${uid}-title`}
              value={form.title}
              maxLength={140}
              placeholder={form.category === "home" ? "f.eks. Badstue" : undefined}
              onChange={(e) => set("title", e.target.value)}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={describedBy(`${uid}-title`, { error: errors.title })}
              autoFocus={!item?.id}
            />
          </Field>

          <Field
            id={`${uid}-body`}
            label="Forklaring"
            hint="Skriv slik du ville forklart det til en gjest. Start linjer med «- » for punktliste."
            error={errors.body}
          >
            <Textarea
              id={`${uid}-body`}
              value={form.body}
              rows={9}
              maxLength={8000}
              onChange={(e) => set("body", e.target.value)}
              aria-invalid={Boolean(errors.body)}
              aria-describedby={describedBy(`${uid}-body`, { hint: true, error: errors.body })}
            />
          </Field>

          {form.category === "local" && (
            <div className="grid gap-5 rounded-md border border-border-subtle p-4">
              <Field id={`${uid}-kind`} label="Type">
                <Select value={form.localKind} onValueChange={(v) => set("localKind", v as LocalKind)}>
                  <SelectTrigger id={`${uid}-kind`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCAL_KIND_KEYS.map((k) => (
                      <SelectItem key={k} value={k}>
                        {LOCAL_KINDS[k].nb}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id={`${uid}-address`} label="Adresse eller sted" optional error={errors["details.address"]}>
                <Input id={`${uid}-address`} value={form.address} onChange={(e) => set("address", e.target.value)} />
              </Field>
              <Field id={`${uid}-url`} label="Nettside" optional error={errors["details.url"]}>
                <Input
                  id={`${uid}-url`}
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  value={form.url}
                  onChange={(e) => set("url", e.target.value)}
                  aria-invalid={Boolean(errors["details.url"])}
                />
              </Field>
            </div>
          )}

          {isPrivateArea ? (
            <p className="flex items-center gap-2 rounded-md bg-surface-sunken px-3 py-2.5 text-sm text-fg-muted">
              <Lock className="size-4 shrink-0" aria-hidden="true" />
              Driftsnotater er alltid private og vises aldri for gjester eller assistenten.
            </p>
          ) : (
            <fieldset className="grid gap-2">
              <legend className="mb-1.5 text-sm font-medium text-fg">Hvem kan se dette?</legend>
              <div className="grid grid-cols-2 gap-2" role="radiogroup">
                {(
                  [
                    ["guest", "Gjestene", "I guiden og for assistenten", Eye],
                    ["private", "Bare deg", "Skjult for gjester", EyeOff],
                  ] as const
                ).map(([value, label, help, Icon]) => (
                  <label
                    key={value}
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-md border p-3 transition-fast transition-colors",
                      form.visibility === value
                        ? "border-brand bg-brand-soft"
                        : "border-border hover:border-border-strong",
                    )}
                  >
                    <input
                      type="radio"
                      name={`${uid}-visibility`}
                      value={value}
                      checked={form.visibility === value}
                      onChange={() => set("visibility", value)}
                      className="sr-only"
                    />
                    <Icon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-medium text-fg">{label}</span>
                      <span className="block text-xs text-fg-subtle">{help}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {!isSuggestion && !isPrivateArea && form.visibility === "guest" && (
            <details className="group rounded-md border border-border-subtle" open={Boolean(item?.translation?.stale)}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2 font-medium text-fg">
                  <Languages className="size-4 text-brand" aria-hidden="true" /> Engelsk versjon
                </span>
                <span className="text-xs text-fg-subtle">
                  {englishStatus(item?.translation ?? null, translationEnabled, form.title !== initial.title || form.body !== initial.body)}
                </span>
              </summary>
              <div className="grid gap-4 border-t border-border-subtle px-4 py-4">
                <p className="text-sm text-fg-subtle">
                  Vises for gjester med engelsk språk, og brukes når de spør på engelsk.
                  {translationEnabled
                    ? " Lages automatisk når du lagrer – rett gjerne opp her."
                    : " Automatisk oversettelse er ikke aktivert, men du kan skrive den selv."}
                </p>
                <Field id={`${uid}-en-title`} label="Tittel (engelsk)">
                  <Input
                    id={`${uid}-en-title`}
                    value={english.title}
                    maxLength={300}
                    lang="en"
                    onChange={(e) => setEnglish((prev) => ({ ...prev, title: e.target.value }))}
                  />
                </Field>
                <Field id={`${uid}-en-body`} label="Forklaring (engelsk)">
                  <Textarea
                    id={`${uid}-en-body`}
                    value={english.body}
                    rows={6}
                    maxLength={16000}
                    lang="en"
                    onChange={(e) => setEnglish((prev) => ({ ...prev, body: e.target.value }))}
                  />
                </Field>
              </div>
            </details>
          )}

          {!isPrivateArea && form.visibility === "guest" && (
            <label className="flex items-start gap-2.5 text-sm">
              <Checkbox
                checked={form.isFeatured}
                onCheckedChange={(v) => set("isFeatured", v === true)}
                className="mt-0.5"
              />
              <span>
                <span className="font-medium text-fg">Vis øverst i guiden</span>
                <span className="block text-fg-subtle">
                  For det gjestene trenger med en gang, som nøkkelboks eller parkering.
                </span>
              </span>
            </label>
          )}
        </div>
      </div>

      <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t border-border-subtle bg-surface px-6 py-4">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
          Avbryt
        </Button>
        {!isSuggestion && (
          <Button type="button" variant="outline" onClick={() => save("draft")} disabled={pending}>
            Lagre som utkast
          </Button>
        )}
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {isSuggestion ? "Godkjenn" : form.visibility === "private" || isPrivateArea ? "Lagre" : "Lagre i guiden"}
        </Button>
      </SheetFooter>

    </form>
  );
}

function englishStatus(
  translation: EditableItem["translation"],
  enabled: boolean,
  norwegianChanged: boolean,
): string {
  if (norwegianChanged && enabled) return "Oppdateres når du lagrer";
  if (!translation) return enabled ? "Lages når du lagrer" : "Ikke oversatt";
  if (translation.stale) return enabled ? "Utdatert – oppdateres når du lagrer" : "Utdatert";
  return translation.origin === "host" ? "Skrevet av deg" : "Oversatt automatisk";
}

"use client";

import { Eye, EyeOff, ImagePlus, Languages, Loader2, Lock, MessageCircleQuestion, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { resizeImage } from "@/lib/client/files";
import { PHOTO_BUCKET, photoUrl } from "@/lib/storage";
import { createClient as createBrowserClient } from "@/lib/supabase/client";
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
import { removeQuestionAlias, saveKnowledgeItem } from "@/lib/actions/knowledge";
import { TRANSLATION_LOCALE_LABELS, TRANSLATION_LOCALES, type TranslationLocale } from "@/lib/translation/locales";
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
  stay_only?: boolean;
  details: { kind?: string; url?: string | null; address?: string | null } | null;
  source?: "host" | "ai" | "import";
  source_excerpt?: string | null;
  translations?: Partial<
    Record<TranslationLocale, { title: string; body: string; origin: "machine" | "host"; stale: boolean }>
  >;
  question_aliases?: string[];
  image?: { path: string; alt: string | null; width: number | null; height: number | null } | null;
  /** Placeholder for the body when starting from a suggested topic. */
  hint?: string;
};

type FormState = {
  category: KnowledgeCategory;
  title: string;
  body: string;
  visibility: "guest" | "private";
  isFeatured: boolean;
  stayOnly: boolean;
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
    stayOnly: item?.stay_only ?? false,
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
  afterSave,
  organizationId,
}: {
  propertyId: string;
  /** null = create new. */
  item: EditableItem | null;
  defaultCategory?: KnowledgeCategory;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Whether automatic (DeepL) translation is configured. */
  translationEnabled?: boolean;
  /** Runs after a successful save, with the saved item's id. */
  afterSave?: (id: string) => Promise<void> | void;
  /** Enables photo upload (photos are stored under the organisation's folder). */
  organizationId?: string;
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
              afterSave={afterSave}
              organizationId={organizationId}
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
  afterSave,
  organizationId,
  onCancel,
  onSaved,
}: {
  propertyId: string;
  item: EditableItem | null;
  defaultCategory: KnowledgeCategory;
  dirtyRef: React.RefObject<boolean>;
  translationEnabled: boolean;
  afterSave?: (id: string) => Promise<void> | void;
  organizationId?: string;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const uid = useId();
  const initial = toFormState(item, defaultCategory);
  const [form, setForm] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const initialTranslations = Object.fromEntries(
    TRANSLATION_LOCALES.map((l) => [l, { title: item?.translations?.[l]?.title ?? "", body: item?.translations?.[l]?.body ?? "" }]),
  ) as Record<TranslationLocale, { title: string; body: string }>;
  const [translations, setTranslations] = useState(initialTranslations);
  const [translationLocale, setTranslationLocale] = useState<TranslationLocale>("en");
  const touchedTranslations = TRANSLATION_LOCALES.filter(
    (l) =>
      translations[l].title !== initialTranslations[l].title || translations[l].body !== initialTranslations[l].body,
  );
  const current = translations[translationLocale];
  const setCurrent = (patch: Partial<{ title: string; body: string }>) =>
    setTranslations((prev) => ({ ...prev, [translationLocale]: { ...prev[translationLocale], ...patch } }));

  const initialImage = item?.image ?? null;
  const [image, setImage] = useState(initialImage);
  const imageTouched = JSON.stringify(image) !== JSON.stringify(initialImage);

  const dirty =
    JSON.stringify(form) !== JSON.stringify(initial) || touchedTranslations.length > 0 || imageTouched;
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
        stayOnly: form.stayOnly,
        details:
          form.category === "local" ? { kind: form.localKind, url: form.url, address: form.address } : {},
        ...(imageTouched && {
          image: image && image.width && image.height ? { ...image, width: image.width, height: image.height } : null,
        }),
        },
        // Only languages the host wrote or corrected themselves; the rest is machine-translated.
        touchedTranslations
          .filter((l) => translations[l].title.trim())
          .map((l) => ({ locale: l, ...translations[l] })),
      );
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.message);
        return;
      }
      await afterSave?.(result.data.id);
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
      onKeyDown={(e) => {
        // ⌘/Ctrl + Enter saves from anywhere in the editor, also from the text area.
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !pending) {
          e.preventDefault();
          save("published");
        }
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
              placeholder={item?.hint}
              onChange={(e) => set("body", e.target.value)}
              aria-invalid={Boolean(errors.body)}
              aria-describedby={describedBy(`${uid}-body`, { hint: true, error: errors.body })}
            />
          </Field>

          {organizationId && (
            <EntryPhoto
              organizationId={organizationId}
              propertyId={propertyId}
              image={image}
              onChange={setImage}
            />
          )}

          {item?.id && (item.question_aliases?.length ?? 0) > 0 && (
            <LearnedQuestions itemId={item.id} initial={item.question_aliases ?? []} />
          )}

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
            <details
              className="group rounded-md border border-border-subtle"
              open={TRANSLATION_LOCALES.some((l) => item?.translations?.[l]?.stale)}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2 font-medium text-fg">
                  <Languages className="size-4 text-brand" aria-hidden="true" /> Oversettelser
                </span>
                <span className="text-xs text-fg-subtle">
                  {translationsSummary(item?.translations, translationEnabled, form.title !== initial.title || form.body !== initial.body)}
                </span>
              </summary>
              <div className="grid gap-4 border-t border-border-subtle px-4 py-4">
                <p className="text-sm text-fg-subtle">
                  Vises for gjester som bruker guiden på andre språk, og brukes når de stiller spørsmål.
                  {translationEnabled
                    ? " Lages automatisk når du lagrer – rett gjerne opp her."
                    : " Automatisk oversettelse er ikke aktivert, men du kan skrive dem selv."}
                </p>
                <div role="tablist" aria-label="Språk" className="flex flex-wrap gap-1.5">
                  {TRANSLATION_LOCALES.map((l) => (
                    <button
                      key={l}
                      type="button"
                      role="tab"
                      aria-selected={l === translationLocale}
                      onClick={() => setTranslationLocale(l)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-sm transition-fast transition-colors",
                        l === translationLocale
                          ? "border-brand bg-brand text-on-brand"
                          : "border-border text-fg hover:border-brand",
                      )}
                    >
                      {TRANSLATION_LOCALE_LABELS[l]}
                      {item?.translations?.[l]?.stale && <span className="sr-only"> (utdatert)</span>}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-fg-subtle">
                  {localeStatus(item?.translations?.[translationLocale], translationEnabled)}
                </p>
                <Field id={`${uid}-tr-title`} label={`Tittel (${TRANSLATION_LOCALE_LABELS[translationLocale].toLowerCase()})`}>
                  <Input
                    id={`${uid}-tr-title`}
                    value={current.title}
                    maxLength={300}
                    lang={translationLocale}
                    onChange={(e) => setCurrent({ title: e.target.value })}
                  />
                </Field>
                <Field id={`${uid}-tr-body`} label={`Forklaring (${TRANSLATION_LOCALE_LABELS[translationLocale].toLowerCase()})`}>
                  <Textarea
                    id={`${uid}-tr-body`}
                    value={current.body}
                    rows={6}
                    maxLength={16000}
                    lang={translationLocale}
                    onChange={(e) => setCurrent({ body: e.target.value })}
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

          {!isPrivateArea && form.visibility === "guest" && (
            <label className="flex items-start gap-2.5 text-sm">
              <Checkbox
                checked={form.stayOnly}
                onCheckedChange={(v) => set("stayOnly", v === true)}
                className="mt-0.5"
              />
              <span>
                <span className="font-medium text-fg">Kun for gjester med booking-lenke</span>
                <span className="block text-fg-subtle">
                  For dørkoder og annet som ikke skal ligge åpent. Vises bare i lenken du lager under Bookinger, fra dagen før
                  ankomst til dagen etter avreise.
                </span>
              </span>
            </label>
          )}
        </div>
      </div>

      <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t border-border-subtle bg-surface px-6 py-4">
        <p className="mr-auto hidden self-center text-xs text-fg-subtle sm:block">
          <kbd className="rounded border border-border px-1 font-sans">Ctrl/⌘</kbd> +{" "}
          <kbd className="rounded border border-border px-1 font-sans">Enter</kbd> lagrer
        </p>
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

function localeStatus(
  translation: { origin: "machine" | "host"; stale: boolean } | undefined,
  enabled: boolean,
): string {
  if (!translation) return enabled ? "Lages automatisk når du lagrer." : "Ikke oversatt ennå.";
  if (translation.stale) return enabled ? "Utdatert – oppdateres når du lagrer." : "Utdatert – den norske teksten er endret.";
  return translation.origin === "host" ? "Skrevet av deg." : "Oversatt automatisk.";
}

function translationsSummary(
  translations: EditableItem["translations"],
  enabled: boolean,
  norwegianChanged: boolean,
): string {
  if (norwegianChanged && enabled) return "Oppdateres når du lagrer";
  const done = TRANSLATION_LOCALES.filter((l) => translations?.[l] && !translations[l]!.stale).length;
  if (done === TRANSLATION_LOCALES.length) return "Alle språk er oversatt";
  if (done === 0) return enabled ? "Lages når du lagrer" : "Ikke oversatt";
  return `${done} av ${TRANSLATION_LOCALES.length} språk`;
}

/** Guest phrasings linked to this entry from Insights — the assistant matches them directly. */
function LearnedQuestions({ itemId, initial }: { itemId: string; initial: string[] }) {
  const [aliases, setAliases] = useState(initial);
  const [pending, startTransition] = useTransition();
  if (aliases.length === 0) return null;
  return (
    <div className="grid gap-2">
      <p className="flex items-center gap-2 text-sm font-medium text-fg">
        <MessageCircleQuestion className="size-4 text-brand" aria-hidden="true" /> Gjestespørsmål dette svarer på
      </p>
      <p className="text-xs text-fg-subtle">Assistenten kjenner igjen disse formuleringene og svarer med dette punktet.</p>
      <ul className="flex flex-wrap gap-1.5">
        {aliases.map((alias) => (
          <li key={alias} className="flex items-center gap-1 rounded-full bg-surface-sunken py-1 pr-1 pl-3 text-sm text-fg">
            «{alias}»
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="rounded-full"
              disabled={pending}
              aria-label={`Fjern «${alias}»`}
              onClick={() =>
                startTransition(async () => {
                  const result = await removeQuestionAlias(itemId, alias);
                  if (result.ok) setAliases((prev) => prev.filter((a) => a !== alias));
                  else toast.error(result.message);
                })
              }
            >
              <X aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Optional photo for an entry — e.g. the fuse box or the sauna switch. */
function EntryPhoto({
  organizationId,
  propertyId,
  image,
  onChange,
}: {
  organizationId: string;
  propertyId: string;
  image: NonNullable<EditableItem["image"]> | null;
  onChange: (image: NonNullable<EditableItem["image"]> | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const { blob, width, height } = await resizeImage(file, 1800, 0.85);
      const path = `${organizationId}/${propertyId}/items/${crypto.randomUUID()}.jpg`;
      const { error } = await createBrowserClient()
        .storage.from(PHOTO_BUCKET)
        .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
      if (error) throw error;
      onChange({ path, alt: image?.alt ?? null, width, height });
    } catch (error) {
      console.error(error);
      toast.error("Bildet kunne ikke lastes opp. Prøv igjen.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium text-fg">
        Bilde <span className="font-normal text-fg-subtle">(valgfritt)</span>
      </p>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
          e.target.value = "";
        }}
      />
      {image ? (
        <div className="grid gap-3">
          <div className="relative aspect-[4/3] w-full max-w-xs overflow-hidden rounded-md bg-surface-sunken">
            <Image src={photoUrl(image.path)} alt={image.alt ?? ""} fill sizes="20rem" className="object-cover" />
          </div>
          <Input
            aria-label="Bildetekst"
            placeholder="Beskriv bildet, f.eks. «Sikringsskapet i gangen»"
            value={image.alt ?? ""}
            maxLength={300}
            onChange={(e) => onChange({ ...image, alt: e.target.value || null })}
          />
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => input.current?.click()}>
              {uploading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ImagePlus aria-hidden="true" />}
              Bytt bilde
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
              Fjern
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={uploading}
          className="flex items-center justify-center gap-2 rounded-md border border-dashed border-border-strong px-4 py-4 text-sm text-fg-muted transition-fast transition-colors hover:border-brand hover:text-fg"
        >
          {uploading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-4" aria-hidden="true" />}
          Legg til bilde – f.eks. av bryteren eller sikringsskapet
        </button>
      )}
    </div>
  );
}

"use client";

import {
  ArrowDown,
  ArrowUp,
  Copy,
  EyeOff,
  KeyRound,
  Languages,
  Lightbulb,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { deleteKnowledgeItem, reorderKnowledge, translateMissing } from "@/lib/actions/knowledge";
import { CATEGORY_META, HOST_CATEGORY_ORDER, type KnowledgeCategory } from "@/lib/domain/categories";
import type { StarterTopic } from "@/lib/domain/property-types";
import { cn } from "@/lib/utils";
import { CopyDialog, type CopyRequest } from "./copy-dialog";
import { type EditableItem, ItemEditor } from "./item-editor";

export type BoardItem = EditableItem & { id: string; position: number };

export function KnowledgeBoard({
  propertyId,
  items,
  suggestionCount,
  translationEnabled,
  untranslatedCount,
  organizationId,
  starterTopics = [],
  hasPropertyType = true,
  otherProperties = [],
  published = false,
}: {
  propertyId: string;
  items: BoardItem[];
  suggestionCount: number;
  translationEnabled: boolean;
  untranslatedCount: number;
  organizationId: string;
  /** Common topics for this kind of place that the guide doesn't cover yet. */
  starterTopics?: StarterTopic[];
  hasPropertyType?: boolean;
  /** Other places in the organisation, for "copy to…". */
  otherProperties?: { id: string; name: string }[];
  /** Published guides are translated automatically within the hour. */
  published?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ item: EditableItem | null; category: KnowledgeCategory } | null>(null);
  const [copying, setCopying] = useState<CopyRequest | null>(null);
  const [showAllTopics, setShowAllTopics] = useState(false);
  const canCopy = otherProperties.length > 0;
  const [deleting, setDeleting] = useState<BoardItem | null>(null);
  const [pending, startTransition] = useTransition();
  const [translating, startTranslating] = useTransition();

  const normalizedQuery = query.trim().toLowerCase();
  const visible = useMemo(
    () =>
      normalizedQuery
        ? items.filter((i) => `${i.title} ${i.body}`.toLowerCase().includes(normalizedQuery))
        : items,
    [items, normalizedQuery],
  );

  const byCategory = (category: KnowledgeCategory) =>
    visible.filter((i) => i.category === category).sort((a, b) => a.position - b.position);

  const move = (item: BoardItem, direction: -1 | 1) => {
    const list = items.filter((i) => i.category === item.category).sort((a, b) => a.position - b.position);
    const index = list.findIndex((i) => i.id === item.id);
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const ids = list.map((i) => i.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    startTransition(async () => {
      const result = await reorderKnowledge(propertyId, item.category, ids);
      if (!result.ok) toast.error(result.message);
    });
  };

  const confirmDelete = () => {
    if (!deleting) return;
    const item = deleting;
    setDeleting(null);
    startTransition(async () => {
      const result = await deleteKnowledgeItem(item.id);
      if (result.ok) toast.success(`«${item.title}» er slettet`);
      else toast.error(result.message);
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12">
      <nav aria-label="Deler av guiden" className="hidden lg:block">
        <ul className="sticky top-8 grid gap-0.5">
          {HOST_CATEGORY_ORDER.map((category) => {
            const count = items.filter((i) => i.category === category).length;
            return (
              <li key={category}>
                <a
                  href={`#${category}`}
                  className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-fg-muted transition-fast transition-colors hover:bg-surface-sunken hover:text-fg"
                >
                  <span>{CATEGORY_META[category].label}</span>
                  <span className="text-xs tabular-nums text-fg-subtle">{count || ""}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="grid min-w-0 content-start gap-10">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1 basis-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-subtle" aria-hidden="true" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Søk i guiden"
              aria-label="Søk i guiden"
              className="pl-9"
            />
          </div>
          <Button variant="outline" asChild>
            <Link href={`/app/properties/${propertyId}/setup`}>
              <Sparkles aria-hidden="true" /> Importer tekst
            </Link>
          </Button>
          <Button onClick={() => setEditing({ item: null, category: "home" })}>
            <Plus aria-hidden="true" /> Nytt punkt
          </Button>
        </div>

        {suggestionCount > 0 && (
          <Link
            href={`/app/properties/${propertyId}/setup#review`}
            className="flex items-center gap-3 rounded-md border border-warning-border bg-warning-soft px-4 py-3 text-sm text-fg hover:border-warning"
          >
            <Sparkles className="size-4 text-warning" aria-hidden="true" />
            <span>
              <strong className="font-medium">{suggestionCount} forslag</strong> venter på godkjenning.
            </span>
          </Link>
        )}

        {untranslatedCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3 text-sm">
            <span className="flex items-center gap-2 text-fg">
              <Languages className="size-4 text-brand" aria-hidden="true" />
              {untranslatedCount} {untranslatedCount === 1 ? "punkt er" : "punkter er"} ikke oversatt ennå.{" "}
              {published ? "Det skjer automatisk innen en time." : "Det skjer automatisk når du publiserer."}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={translating}
              onClick={() =>
                startTranslating(async () => {
                  const result = await translateMissing(propertyId);
                  if (result.ok) toast.success("Guiden er oversatt til engelsk, tysk, nederlandsk, fransk og spansk");
                  else toast.error(result.message);
                })
              }
            >
              {translating && <Loader2 className="animate-spin" aria-hidden="true" />}
              Oversett nå
            </Button>
          </div>
        )}

        {!normalizedQuery && starterTopics.length > 0 && (
          <section aria-labelledby="starter-heading" className="rounded-lg border border-border bg-surface p-4">
            <h2 id="starter-heading" className="flex items-center gap-2 text-sm font-medium text-fg">
              <Lightbulb className="size-4 text-accent" aria-hidden="true" /> Dette spør gjester ofte om
            </h2>
            <p className="mt-0.5 text-sm text-fg-subtle">
              Trykk for å skrive et punkt om det.
              {!hasPropertyType && (
                <>
                  {" "}
                  <Link href={`/app/properties/${propertyId}/details`} className="text-brand underline underline-offset-4">
                    Velg type sted
                  </Link>{" "}
                  for forslag som passer akkurat ditt.
                </>
              )}
            </p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {(showAllTopics ? starterTopics : starterTopics.slice(0, 8)).map((topic) => (
                <li key={topic.title}>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        category: topic.category,
                        item: {
                          category: topic.category,
                          title: topic.title,
                          body: "",
                          hint: topic.hint,
                          visibility: "guest",
                          status: "published",
                          is_featured: false,
                          details: null,
                        },
                      })
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-dashed border-border-strong px-3 text-sm text-fg transition-fast transition-colors hover:border-brand hover:text-brand"
                  >
                    <Plus className="size-3.5" aria-hidden="true" /> {topic.title}
                  </button>
                </li>
              ))}
              {!showAllTopics && starterTopics.length > 8 && (
                <li>
                  <button
                    type="button"
                    onClick={() => setShowAllTopics(true)}
                    className="inline-flex h-8 items-center px-2 text-sm text-fg-muted underline underline-offset-4 hover:text-fg"
                  >
                    {starterTopics.length - 8} til
                  </button>
                </li>
              )}
            </ul>
          </section>
        )}

        {normalizedQuery && visible.length === 0 && (
          <p className="rounded-md bg-surface-sunken px-4 py-6 text-center text-sm text-fg-muted">
            Ingen treff på «{query}». Finnes det ikke ennå?{" "}
            <button
              type="button"
              className="font-medium text-brand underline underline-offset-4"
              onClick={() => setEditing({ item: null, category: "home" })}
            >
              Legg det til
            </button>
          </p>
        )}

        {HOST_CATEGORY_ORDER.map((category) => {
          const list = byCategory(category);
          if (normalizedQuery && list.length === 0) return null;
          const meta = CATEGORY_META[category];
          return (
            <section key={category} id={category} aria-labelledby={`${category}-heading`} className="scroll-mt-24">
              <div className="flex items-end justify-between gap-4 border-b border-border pb-3">
                <div>
                  <h2 id={`${category}-heading`} className="font-display-tight flex items-center gap-2 text-xl text-fg">
                    {meta.label}
                    {category === "operations" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-sunken px-2 py-0.5 font-sans text-xs font-medium text-fg-muted">
                        <EyeOff className="size-3" aria-hidden="true" /> Privat
                      </span>
                    )}
                  </h2>
                  <p className="mt-0.5 text-sm text-fg-subtle">{meta.hint}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {canCopy && list.length > 0 && !normalizedQuery && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCopying({ itemIds: list.map((i) => i.id), label: `Hele «${meta.label}» (${list.length})` })}
                      aria-label={`Kopier ${meta.label} til et annet sted`}
                    >
                      <Copy aria-hidden="true" /> Kopier
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditing({ item: null, category })}
                    aria-label={`Legg til i ${meta.label}`}
                  >
                    <Plus aria-hidden="true" /> Legg til
                  </Button>
                </div>
              </div>

              {list.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setEditing({ item: null, category })}
                  className="mt-3 w-full rounded-md border border-dashed border-border-strong px-4 py-4 text-left text-sm text-fg-muted transition-fast transition-colors hover:border-brand hover:text-fg"
                >
                  {meta.emptyPrompt}
                </button>
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {list.map((item, index) => (
                    <li key={item.id} className="group flex items-start gap-3 py-3">
                      <button
                        type="button"
                        onClick={() => setEditing({ item, category })}
                        className="min-w-0 flex-1 rounded-sm text-left"
                      >
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-fg group-hover:text-brand">{item.title}</span>
                          <ItemBadges item={item} />
                        </span>
                        {item.body && (
                          <span className="mt-0.5 line-clamp-2 block text-sm text-fg-muted">{item.body}</span>
                        )}
                      </button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Valg for ${item.title}`} disabled={pending}>
                            <MoreHorizontal aria-hidden="true" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setEditing({ item, category })}>
                            <Pencil aria-hidden="true" /> Rediger
                          </DropdownMenuItem>
                          <DropdownMenuItem disabled={index === 0} onSelect={() => move(item, -1)}>
                            <ArrowUp aria-hidden="true" /> Flytt opp
                          </DropdownMenuItem>
                          <DropdownMenuItem disabled={index === list.length - 1} onSelect={() => move(item, 1)}>
                            <ArrowDown aria-hidden="true" /> Flytt ned
                          </DropdownMenuItem>
                          {canCopy && (
                            <DropdownMenuItem onSelect={() => setCopying({ itemIds: [item.id], label: `«${item.title}»` })}>
                              <Copy aria-hidden="true" /> Kopier til et annet sted
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(item)}>
                            <Trash2 aria-hidden="true" /> Slett
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <ItemEditor
        propertyId={propertyId}
        item={editing?.item ?? null}
        defaultCategory={editing?.category}
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        translationEnabled={translationEnabled}
        organizationId={organizationId}
      />

      {canCopy && <CopyDialog request={copying} onClose={() => setCopying(null)} properties={otherProperties} />}

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Slette «{deleting?.title}»?</AlertDialogTitle>
            <AlertDialogDescription>
              Punktet fjernes fra guiden, og assistenten bruker det ikke lenger. Dette kan ikke angres.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Slett
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ItemBadges({ item }: { item: BoardItem }) {
  const badge = "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs font-medium";
  return (
    <>
      {item.status === "draft" && <span className={cn(badge, "bg-surface-strong text-fg-muted")}>Utkast</span>}
      {item.visibility === "private" && item.category !== "operations" && (
        <span className={cn(badge, "bg-surface-sunken text-fg-muted")}>
          <EyeOff className="size-3" aria-hidden="true" /> Privat
        </span>
      )}
      {item.stay_only && (
        <span className={cn(badge, "bg-accent-soft text-accent")}>
          <KeyRound className="size-3" aria-hidden="true" /> Kun booking
        </span>
      )}
      {item.is_featured && (
        <span className={cn(badge, "bg-brand-soft text-brand")}>
          <Star className="size-3" aria-hidden="true" /> Øverst
        </span>
      )}
    </>
  );
}

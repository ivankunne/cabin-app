"use client";

import {
  ArrowRight,
  Check,
  CircleAlert,
  MessageCircleQuestion,
  PackageOpen,
  Pencil,
  ShoppingBag,
  Sparkles,
  X,
  Wrench,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  type EditableItem,
  ItemEditor,
} from "@/components/knowledge/item-editor";
import { Button } from "@/components/ui/button";
import { setFeedbackResolved } from "@/lib/actions/feedback";
import { decideExtraRequest } from "@/lib/actions/extras";
import { linkQuestionToItem } from "@/lib/actions/knowledge";
import { resolveReport } from "@/lib/actions/stays";
import { timeAgo } from "@/lib/format";
import { photoUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

export type AttentionItem =
  | {
      type: "guest_issue" | "missing_info";
      id: string;
      place: string;
      placeId: string;
      message: string | null;
      context: string | null;
      photo: string | null;
      at: string;
    }
  | {
      type: "cleaner_issue" | "cleaner_restock";
      id: string;
      place: string;
      placeId: string;
      message: string | null;
      who: string | null;
      photo: string | null;
      at: string;
    }
  | {
      type: "unanswered";
      id: string;
      place: string;
      placeId: string;
      question: string;
      at: string;
      more: number;
    }
  | {
      type: "suggestions";
      id: string;
      place: string;
      placeId: string;
      count: number;
    }
  | {
      type: "extra_request";
      id: string;
      place: string;
      placeId: string;
      title: string;
      guest: string;
      message: string | null;
      at: string;
    };

const META = {
  extra_request: {
    icon: ShoppingBag,
    tone: "bg-success-soft text-success",
    title: "Bestilling fra gjest",
  },
  guest_issue: {
    icon: Wrench,
    tone: "bg-accent-soft text-accent",
    title: "Gjest meldte om et problem",
  },
  missing_info: {
    icon: MessageCircleQuestion,
    tone: "bg-warning-soft text-warning",
    title: "Gjest savnet informasjon",
  },
  cleaner_issue: {
    icon: CircleAlert,
    tone: "bg-accent-soft text-accent",
    title: "Renholder: noe er ødelagt",
  },
  cleaner_restock: {
    icon: PackageOpen,
    tone: "bg-warning-soft text-warning",
    title: "Renholder: må fylles på",
  },
  unanswered: {
    icon: MessageCircleQuestion,
    tone: "bg-surface-sunken text-fg-muted",
    title: "Guiden manglet svar",
  },
  suggestions: {
    icon: Sparkles,
    tone: "bg-brand-soft text-brand",
    title: "Forslag til guiden",
  },
} as const;

/** Everything that needs the host, newest first, each with a one-tap action. */
type Draft = {
  placeId: string;
  item: EditableItem;
  done: (itemId: string) => Promise<unknown>;
};

const draftFrom = (title: string): EditableItem => ({
  category: "home",
  title: title.replace(/\?+$/, "").trim().slice(0, 140),
  body: "",
  visibility: "guest",
  status: "published",
  is_featured: false,
  details: null,
});

export function AttentionList({
  items,
  translationEnabled,
}: {
  items: AttentionItem[];
  translationEnabled: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState<Draft | null>(null);
  const resolve = (item: AttentionItem) =>
    startTransition(async () => {
      const result =
        item.type === "cleaner_issue" || item.type === "cleaner_restock"
          ? await resolveReport(item.id, true)
          : await setFeedbackResolved(item.id, true);
      if (!result.ok) toast.error(result.message);
      else toast.success("Markert som løst");
    });

  return (
    <>
      <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
        {items.map((item) => {
          const meta = META[item.type];
          const Icon = meta.icon;
          const base = `/app/properties/${item.placeId}`;
          return (
            <li
              key={`${item.type}:${item.id}`}
              className="flex flex-wrap items-start gap-3 px-4 py-4"
            >
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full",
                  meta.tone,
                )}
                aria-hidden="true"
              >
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1 basis-56">
                <p className="text-sm font-medium text-fg">
                  {item.type === "suggestions"
                    ? `${item.count} forslag venter på godkjenning`
                    : item.type === "extra_request"
                      ? `${item.guest} vil ha: ${item.title}`
                      : meta.title}
                </p>
                <p className="text-xs text-fg-subtle">
                  {item.place}
                  {"at" in item && ` · ${timeAgo(item.at)}`}
                  {"who" in item && item.who && ` · ${item.who}`}
                  {"context" in item &&
                    item.context &&
                    ` · om «${item.context}»`}
                </p>
                {"message" in item && item.message && (
                  <p className="mt-1 text-fg">«{item.message}»</p>
                )}
                {item.type === "unanswered" && (
                  <p className="mt-1 text-fg">«{item.question}»</p>
                )}
                {item.type === "unanswered" && item.more > 0 && (
                  <Link
                    href={`${base}/insights`}
                    className="mt-1 inline-block text-xs text-brand underline-offset-4 hover:underline"
                  >
                    + {item.more} flere spørsmål uten svar
                  </Link>
                )}
                {"photo" in item && item.photo && (
                  <a
                    href={photoUrl(item.photo)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 block w-32 overflow-hidden rounded-md"
                  >
                    <Image
                      src={photoUrl(item.photo)}
                      alt="Vedlagt bilde"
                      width={256}
                      height={192}
                      className="aspect-[4/3] object-cover"
                    />
                  </a>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap gap-1.5">
                {item.type === "unanswered" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setDraft({
                        placeId: item.placeId,
                        item: draftFrom(item.question),
                        done: (itemId) => linkQuestionToItem(item.id, itemId),
                      })
                    }
                  >
                    <Pencil aria-hidden="true" /> Skriv svar
                  </Button>
                )}
                {item.type === "suggestions" && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`${base}/setup#review`}>
                      Se over <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                )}
                {item.type === "missing_info" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setDraft({
                        placeId: item.placeId,
                        item: draftFrom(item.context ?? item.message ?? ""),
                        done: () => setFeedbackResolved(item.id, true),
                      })
                    }
                  >
                    <Pencil aria-hidden="true" /> Skriv svar
                  </Button>
                )}
                {item.type === "extra_request" && (
                  <>
                    <Button
                      size="sm"
                      disabled={pending}
                      onClick={() =>
                        startTransition(async () => {
                          const result = await decideExtraRequest(item.id, "approved");
                          if (!result.ok) toast.error(result.message);
                          else toast.success("Godtatt – gjesten ser svaret i guiden");
                        })
                      }
                    >
                      <Check aria-hidden="true" /> Godta
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={pending}
                      aria-label={`Avslå: ${item.title}`}
                      onClick={() =>
                        startTransition(async () => {
                          const result = await decideExtraRequest(item.id, "declined");
                          if (!result.ok) toast.error(result.message);
                        })
                      }
                    >
                      <X aria-hidden="true" />
                    </Button>
                  </>
                )}
                {item.type !== "unanswered" && item.type !== "suggestions" && item.type !== "extra_request" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => resolve(item)}
                  >
                    <Check aria-hidden="true" /> Løst
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {draft && (
        <ItemEditor
          propertyId={draft.placeId}
          item={draft.item}
          open
          onOpenChange={(open) => !open && setDraft(null)}
          translationEnabled={translationEnabled}
          afterSave={async (itemId) => {
            await draft.done(itemId);
          }}
        />
      )}
    </>
  );
}

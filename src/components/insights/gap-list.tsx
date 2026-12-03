"use client";

import { Link2, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { type EditableItem, ItemEditor } from "@/components/knowledge/item-editor";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { linkQuestionToItem } from "@/lib/actions/knowledge";
import { timeAgo } from "@/lib/format";

/**
 * Questions the guide couldn't answer. Each is a shortcut to filling the
 * gap: write a new entry, or point to the entry that already answers it.
 * Either way the guest's phrasing is remembered, so the assistant gets it
 * right next time.
 */
export function GapList({
  propertyId,
  questions,
  items,
  translationEnabled,
}: {
  propertyId: string;
  questions: { id: string; question: string; created_at: string }[];
  items: { id: string; title: string }[];
  translationEnabled: boolean;
}) {
  const [draft, setDraft] = useState<{ questionId: string; item: EditableItem } | null>(null);
  const [pending, startTransition] = useTransition();

  const link = (questionId: string, itemId: string) =>
    startTransition(async () => {
      const result = await linkQuestionToItem(questionId, itemId);
      if (result.ok) toast.success("Koblet – assistenten svarer på dette neste gang");
      else toast.error(result.message);
    });

  return (
    <>
      <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
        {questions.map((q) => (
          <li key={q.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1 basis-56">
              <p className="text-fg">«{q.question}»</p>
              <p className="text-xs text-fg-subtle">{timeAgo(q.created_at)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {items.length > 0 && (
                <Select onValueChange={(itemId) => link(q.id, itemId)} disabled={pending}>
                  <SelectTrigger size="sm" className="w-48" aria-label={`Svaret på «${q.question}» står i …`}>
                    <Link2 className="size-3.5 text-fg-subtle" aria-hidden="true" />
                    <SelectValue placeholder="Svaret står i …" />
                  </SelectTrigger>
                  <SelectContent>
                    {items.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setDraft({
                    questionId: q.id,
                    item: {
                      category: "home",
                      title: q.question.replace(/\?+$/, "").slice(0, 140),
                      body: "",
                      visibility: "guest",
                      status: "draft",
                      is_featured: false,
                      details: null,
                    },
                  })
                }
              >
                <Plus aria-hidden="true" /> Skriv svar
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <ItemEditor
        propertyId={propertyId}
        item={draft?.item ?? null}
        open={draft !== null}
        onOpenChange={(open) => !open && setDraft(null)}
        translationEnabled={translationEnabled}
        afterSave={async (itemId) => {
          if (draft) await linkQuestionToItem(draft.questionId, itemId);
        }}
      />
    </>
  );
}

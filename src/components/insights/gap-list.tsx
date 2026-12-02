"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { type EditableItem, ItemEditor } from "@/components/knowledge/item-editor";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/format";

/** Questions the guide couldn't answer, each one a shortcut to filling the gap. */
export function GapList({
  propertyId,
  questions,
}: {
  propertyId: string;
  questions: { id: string; question: string; created_at: string }[];
}) {
  const [draft, setDraft] = useState<EditableItem | null>(null);
  return (
    <>
      <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
        {questions.map((q) => (
          <li key={q.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1 basis-56">
              <p className="text-fg">«{q.question}»</p>
              <p className="text-xs text-fg-subtle">{timeAgo(q.created_at)}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setDraft({
                  category: "home",
                  title: q.question.replace(/\?+$/, "").slice(0, 140),
                  body: "",
                  visibility: "guest",
                  status: "draft",
                  is_featured: false,
                  details: null,
                })
              }
            >
              <Plus aria-hidden="true" /> Legg til svar
            </Button>
          </li>
        ))}
      </ul>
      <ItemEditor
        propertyId={propertyId}
        item={draft}
        open={draft !== null}
        onOpenChange={(open) => !open && setDraft(null)}
      />
    </>
  );
}

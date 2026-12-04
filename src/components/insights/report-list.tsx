"use client";

import { Check, Undo2 } from "lucide-react";
import Image from "next/image";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setFeedbackResolved } from "@/lib/actions/feedback";
import { timeAgo } from "@/lib/format";
import { photoUrl } from "@/lib/storage";

type Report = {
  id: string;
  kind: string;
  message: string | null;
  context: string | null;
  photo_path?: string | null;
  created_at: string;
};

export function ReportList({ reports }: { reports: Report[] }) {
  const [pending, startTransition] = useTransition();
  return (
    <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
      {reports.map((r) => (
        <li key={r.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
          <div className="min-w-0 flex-1 basis-56">
            {r.kind === "issue" && <p className="text-xs font-semibold text-accent">Problem meldt av gjest</p>}
            {r.context && <p className="text-xs font-medium text-fg-subtle">{r.context}</p>}
            <p className="text-fg">{r.message ? `«${r.message}»` : "Gjesten meldte fra uten kommentar."}</p>
            <p className="text-xs text-fg-subtle">{timeAgo(r.created_at)}</p>
            {r.photo_path && (
              <a href={photoUrl(r.photo_path)} target="_blank" rel="noreferrer" className="mt-2 block w-40 overflow-hidden rounded-md">
                <Image src={photoUrl(r.photo_path)} alt="Bilde fra gjesten" width={320} height={240} className="aspect-[4/3] object-cover" />
              </a>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await setFeedbackResolved(r.id, true);
                if (!result.ok) {
                  toast.error(result.message);
                  return;
                }
                toast("Markert som løst", {
                  action: {
                    label: (
                      <span className="inline-flex items-center gap-1">
                        <Undo2 className="size-3" /> Angre
                      </span>
                    ),
                    onClick: () => void setFeedbackResolved(r.id, false),
                  },
                });
              })
            }
          >
            <Check aria-hidden="true" /> Løst
          </Button>
        </li>
      ))}
    </ul>
  );
}

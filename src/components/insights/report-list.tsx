"use client";

import { Check, Undo2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setFeedbackResolved } from "@/lib/actions/feedback";
import { timeAgo } from "@/lib/format";

type Report = { id: string; kind: string; message: string | null; context: string | null; created_at: string };

export function ReportList({ reports }: { reports: Report[] }) {
  const [pending, startTransition] = useTransition();
  return (
    <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
      {reports.map((r) => (
        <li key={r.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
          <div className="min-w-0 flex-1 basis-56">
            {r.context && <p className="text-xs font-medium text-fg-subtle">{r.context}</p>}
            <p className="text-fg">{r.message ? `«${r.message}»` : "Gjesten savnet informasjon her."}</p>
            <p className="text-xs text-fg-subtle">{timeAgo(r.created_at)}</p>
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

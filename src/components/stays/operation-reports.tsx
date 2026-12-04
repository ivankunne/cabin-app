"use client";

import { Check, CircleAlert, MessageSquare, PackageOpen, Sparkles, Undo2 } from "lucide-react";
import Image from "next/image";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { resolveReport } from "@/lib/actions/stays";
import { timeAgo } from "@/lib/format";
import { photoUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

type Report = {
  id: string;
  kind: string;
  message: string | null;
  photo_path: string | null;
  reporter_name: string | null;
  resolved_at: string | null;
  created_at: string;
};

const KIND: Record<string, { label: string; icon: typeof Check; tone: string }> = {
  done: { label: "Ferdig vasket", icon: Sparkles, tone: "bg-success-soft text-success" },
  issue: { label: "Noe er ødelagt", icon: CircleAlert, tone: "bg-accent-soft text-accent" },
  restock: { label: "Må fylles på", icon: PackageOpen, tone: "bg-warning-soft text-warning" },
  note: { label: "Beskjed", icon: MessageSquare, tone: "bg-surface-sunken text-fg-muted" },
};

export function OperationReports({ reports }: { reports: Report[] }) {
  const [pending, startTransition] = useTransition();
  return (
    <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
      {reports.map((r) => {
        const kind = KIND[r.kind] ?? KIND.note;
        const Icon = kind.icon;
        const needsAction = r.kind === "issue" || r.kind === "restock";
        return (
          <li key={r.id} className={cn("flex flex-wrap items-start gap-3 px-4 py-3", r.resolved_at && "opacity-60")}>
            <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", kind.tone)} aria-hidden="true">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1 basis-56">
              <p className="text-sm font-medium text-fg">
                {kind.label}
                {r.resolved_at && <span className="font-normal text-fg-subtle"> · løst</span>}
              </p>
              {r.message && <p className="text-fg">«{r.message}»</p>}
              <p className="text-xs text-fg-subtle">
                {r.reporter_name ? `${r.reporter_name} · ` : ""}
                {timeAgo(r.created_at)}
              </p>
              {r.photo_path && (
                <a href={photoUrl(r.photo_path)} target="_blank" rel="noreferrer" className="mt-2 block w-40 overflow-hidden rounded-md">
                  <Image src={photoUrl(r.photo_path)} alt="Bilde fra renholderen" width={320} height={240} className="aspect-[4/3] object-cover" />
                </a>
              )}
            </div>
            {needsAction && (
              <Button
                variant="ghost"
                size="sm"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const next = !r.resolved_at;
                    const result = await resolveReport(r.id, next);
                    if (!result.ok) {
                      toast.error(result.message);
                      return;
                    }
                    if (next)
                      toast("Markert som løst", {
                        action: {
                          label: (
                            <span className="inline-flex items-center gap-1">
                              <Undo2 className="size-3" /> Angre
                            </span>
                          ),
                          onClick: () => void resolveReport(r.id, false),
                        },
                      });
                  })
                }
              >
                {r.resolved_at ? (
                  <>
                    <Undo2 aria-hidden="true" /> Åpne igjen
                  </>
                ) : (
                  <>
                    <Check aria-hidden="true" /> Løst
                  </>
                )}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

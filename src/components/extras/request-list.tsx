"use client";

import { Check, Undo2, X } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { decideExtraRequest } from "@/lib/actions/extras";
import { stayRange } from "@/lib/domain/stays";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ExtraRequestRow = {
  id: string;
  extra_title: string;
  guest_name: string | null;
  contact: string | null;
  message: string | null;
  status: "pending" | "approved" | "declined";
  created_at: string;
  stay: { guest_name: string | null; check_in: string; check_out: string } | null;
  place?: string;
};

const STATUS = {
  pending: { label: "Venter på deg", className: "bg-warning-soft text-warning" },
  approved: { label: "Godtatt", className: "bg-success-soft text-success" },
  declined: { label: "Avslått", className: "bg-surface-sunken text-fg-muted" },
} as const;

/** Guest requests for extras: approve or decline with one tap; guests with a booking link see the answer. */
export function RequestList({ requests }: { requests: ExtraRequestRow[] }) {
  const [pending, startTransition] = useTransition();
  const decide = (r: ExtraRequestRow, status: "approved" | "declined") =>
    startTransition(async () => {
      const result = await decideExtraRequest(r.id, status);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast(status === "approved" ? "Godtatt" : "Avslått", {
        description: r.stay ? "Gjesten ser svaret i guiden sin." : r.contact ? `Gi beskjed til ${r.contact}.` : undefined,
        action: { label: <Undo2 className="size-3" aria-label="Angre" />, onClick: () => void decideExtraRequest(r.id, "pending") },
      });
    });

  return (
    <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
      {requests.map((r) => {
        const who = r.stay?.guest_name ?? r.guest_name ?? "Gjest";
        return (
          <li key={r.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
            <div className="min-w-0 flex-1 basis-56">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS[r.status].className)}>
                  {STATUS[r.status].label}
                </span>
                <span className="text-xs text-fg-subtle">
                  {r.place ? `${r.place} · ` : ""}
                  {timeAgo(r.created_at)}
                </span>
              </div>
              <p className="mt-1 font-medium text-fg">
                {who} vil ha: {r.extra_title}
              </p>
              <p className="text-sm text-fg-muted">
                {r.stay ? `Booking ${stayRange(r.stay.check_in, r.stay.check_out)}` : r.contact ? `Kontakt: ${r.contact}` : null}
              </p>
              {r.message && <p className="mt-1 text-sm text-fg">«{r.message}»</p>}
            </div>
            {r.status === "pending" && (
              <div className="flex shrink-0 gap-1.5">
                <Button size="sm" disabled={pending} onClick={() => decide(r, "approved")}>
                  <Check aria-hidden="true" /> Godta
                </Button>
                <Button size="sm" variant="ghost" disabled={pending} onClick={() => decide(r, "declined")}>
                  <X aria-hidden="true" /> Avslå
                </Button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

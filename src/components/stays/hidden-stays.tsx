"use client";

import { Eye } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setStayIgnored } from "@/lib/actions/stays";
import { stayRange } from "@/lib/domain/stays";

/** Calendar dates the host marked "not a booking" — kept so they can be restored. */
export function HiddenStays({ stays }: { stays: { id: string; check_in: string; check_out: string; feedLabel: string | null }[] }) {
  const [pending, startTransition] = useTransition();
  return (
    <details className="group">
      <summary className="cursor-pointer text-sm text-fg-muted hover:text-fg">
        Skjulte datoer ({stays.length}) – merket som «ikke en booking»
      </summary>
      <ul className="mt-2 divide-y divide-border-subtle rounded-lg border border-border bg-surface">
        {stays.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
            <span className="text-fg-muted">
              {stayRange(s.check_in, s.check_out)}
              {s.feedLabel && <span className="text-fg-subtle"> · {s.feedLabel}</span>}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await setStayIgnored(s.id, false);
                  if (!result.ok) toast.error(result.message);
                  else toast.success("Vises som booking igjen");
                })
              }
            >
              <Eye aria-hidden="true" /> Vis som booking
            </Button>
          </li>
        ))}
      </ul>
    </details>
  );
}

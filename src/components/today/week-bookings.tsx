import { ArrowRight, LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { CopyButton } from "@/components/common/copy-button";
import { stayDay } from "@/lib/domain/stays";

type Row = {
  key: string;
  kind: "in" | "out";
  date: string;
  guest: string | null;
  place: string;
  placeId: string;
  link: string;
  eta?: string | null;
};

function dayLabel(iso: string, today: string): string {
  if (iso === today) return "I dag";
  const tomorrow = new Date(`${today}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  if (iso === tomorrow.toISOString().slice(0, 10)) return "I morgen";
  return stayDay(iso);
}

/** Arrivals and departures for the next seven days, grouped by day. */
export function WeekBookings({ rows, today }: { rows: Row[]; today: string }) {
  const days = [...new Set(rows.map((r) => r.date))].sort();
  return (
    <div className="grid gap-5">
      {days.map((day) => (
        <div key={day}>
          <h3 className={day === today ? "text-sm font-semibold text-fg" : "text-sm font-medium text-fg-muted"}>
            {dayLabel(day, today)}
          </h3>
          <ul className="mt-2 divide-y divide-border-subtle rounded-lg border border-border bg-surface">
            {rows
              .filter((r) => r.date === day)
              .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "out" ? -1 : 1))
              .map((r) => (
                <li key={r.key} className="flex items-center gap-3 px-4 py-3">
                  <span
                    className={
                      r.kind === "in"
                        ? "flex size-8 shrink-0 items-center justify-center rounded-full bg-success-soft text-success"
                        : "flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-fg-muted"
                    }
                    aria-hidden="true"
                  >
                    {r.kind === "in" ? <LogIn className="size-4" /> : <LogOut className="size-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-fg">
                      {r.kind === "in" ? "Ankomst" : "Avreise"}: {r.guest ?? "gjest uten navn"}
                    </p>
                    {r.kind === "in" && r.eta && <p className="text-xs font-medium text-fg">Kommer ca. kl. {r.eta}</p>}
                    <p className="text-xs text-fg-subtle">{r.place}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {r.kind === "in" && <CopyButton value={r.link} size="sm" label="Lenke" copiedLabel="Kopiert" aria-label={`Kopier lenke til ${r.guest ?? "gjesten"}`} />}
                    <Link
                      href={`/app/properties/${r.placeId}/stays`}
                      className="inline-flex h-8 items-center gap-1 rounded-sm px-2 text-sm text-fg-muted hover:bg-surface-sunken hover:text-fg"
                      aria-label={`Åpne bookinger for ${r.place}`}
                    >
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

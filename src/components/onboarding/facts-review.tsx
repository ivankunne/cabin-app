"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { applyExtractedFacts } from "@/lib/actions/properties";
import type { ImportedFacts as ExtractedFacts } from "@/lib/import/parse-text";

const LABELS: Record<keyof ExtractedFacts, string> = {
  wifiNetwork: "Wi-Fi-nettverk",
  wifiPassword: "Wi-Fi-passord",
  checkInTime: "Innsjekk fra",
  checkOutTime: "Utsjekk innen",
  hostPhone: "Telefon",
  hostEmail: "E-post",
  maxGuests: "Maks antall gjester",
  address: "Adresse",
};

/**
 * Structured facts the assistant found. Values only change when the host
 * ticks them — and existing values are not ticked by default.
 */
export function FactsReview({
  propertyId,
  facts,
  current,
}: {
  propertyId: string;
  facts: ExtractedFacts;
  current: Partial<Record<keyof ExtractedFacts, string | number | null>>;
}) {
  const found = (Object.keys(LABELS) as (keyof ExtractedFacts)[]).filter((key) => {
    const value = facts[key];
    return value !== null && value !== undefined && String(value).trim() !== "" && String(value) !== String(current[key] ?? "");
  });
  const [selected, setSelected] = useState<Set<keyof ExtractedFacts>>(
    () => new Set(found.filter((key) => !current[key])),
  );
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  if (found.length === 0 || done) return null;

  const apply = () =>
    startTransition(async () => {
      const payload = Object.fromEntries([...selected].map((key) => [key, facts[key]]));
      const result = await applyExtractedFacts(propertyId, payload);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("Opplysningene er lagt inn");
      setDone(true);
    });

  return (
    <section aria-labelledby="facts-heading" className="rounded-lg border border-border bg-surface p-5 shadow-xs">
      <h2 id="facts-heading" className="font-medium text-fg">
        Vi fant også disse opplysningene i teksten
      </h2>
      <p className="mt-1 text-sm text-fg-muted">Huk av for det du vil bruke. Du kan endre alt senere under Detaljer.</p>
      <ul className="mt-4 divide-y divide-border-subtle">
        {found.map((key) => (
          <li key={key}>
            <label className="flex items-start gap-3 py-2.5">
              <Checkbox
                className="mt-0.5"
                checked={selected.has(key)}
                onCheckedChange={(checked) =>
                  setSelected((prev) => {
                    const next = new Set(prev);
                    if (checked === true) next.add(key);
                    else next.delete(key);
                    return next;
                  })
                }
              />
              <span className="min-w-0 flex-1 text-sm">
                <span className="block text-fg-subtle">{LABELS[key]}</span>
                <span className="block font-medium break-words text-fg">{String(facts[key])}</span>
                {current[key] ? (
                  <span className="block text-xs text-warning">Erstatter: {String(current[key])}</span>
                ) : null}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" onClick={() => setDone(true)}>
          Hopp over
        </Button>
        <Button onClick={apply} disabled={pending || selected.size === 0}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          Bruk valgte ({selected.size})
        </Button>
      </div>
    </section>
  );
}

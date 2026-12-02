import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import type { Readiness } from "@/lib/domain/readiness";
import { cn } from "@/lib/utils";

export function ReadinessChecklist({ propertyId, readiness }: { propertyId: string; readiness: Readiness }) {
  const sorted = [...readiness.checks].sort((a, b) => Number(a.done) - Number(b.done) || Number(b.essential) - Number(a.essential));
  return (
    <ul className="divide-y divide-border-subtle">
      {sorted.map((check) => {
        const href =
          check.target.kind === "details"
            ? `/app/properties/${propertyId}/details#${check.target.anchor}`
            : `/app/properties/${propertyId}/guide?category=${check.target.category}`;
        return (
          <li key={check.key}>
            <Link
              href={href}
              className="group flex items-start gap-3 py-3 transition-fast transition-colors hover:text-fg"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                  check.done ? "border-brand bg-brand text-on-brand" : "border-border-input",
                )}
              >
                {check.done && <Check className="size-3" strokeWidth={3} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm font-medium", check.done ? "text-fg-muted" : "text-fg")}>
                  {check.label}
                  {check.essential && !check.done && (
                    <span className="ml-2 rounded-full bg-accent-soft px-1.5 py-0.5 text-xs font-medium text-accent">
                      Viktig
                    </span>
                  )}
                  <span className="sr-only">{check.done ? " – ferdig" : " – mangler"}</span>
                </span>
                {!check.done && <span className="mt-0.5 block text-sm text-fg-subtle">{check.description}</span>}
              </span>
              {!check.done && (
                <ArrowRight
                  className="mt-0.5 size-4 shrink-0 text-fg-subtle transition-transform transition-fast group-hover:translate-x-0.5 group-hover:text-brand"
                  aria-hidden="true"
                />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

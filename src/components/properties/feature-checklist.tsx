import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type FeatureStep = { key: string; label: string; description: string; href: string; done: boolean };

/** "Get more out of Hostwell": leads hosts to the tools that are easy to miss. */
export function FeatureChecklist({ steps }: { steps: FeatureStep[] }) {
  const sorted = [...steps].sort((a, b) => Number(a.done) - Number(b.done));
  return (
    <ul className="divide-y divide-border-subtle">
      {sorted.map((step) => (
        <li key={step.key}>
          <Link href={step.href} className="group flex items-start gap-3 py-3">
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                step.done ? "border-brand bg-brand text-on-brand" : "border-border-input",
              )}
            >
              {step.done && <Check className="size-3" strokeWidth={3} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className={cn("block text-sm font-medium", step.done ? "text-fg-muted" : "text-fg group-hover:text-brand")}>
                {step.label}
                <span className="sr-only">{step.done ? " – ferdig" : " – ikke gjort"}</span>
              </span>
              {!step.done && <span className="mt-0.5 block text-sm text-fg-subtle">{step.description}</span>}
            </span>
            {!step.done && (
              <ArrowRight
                className="mt-0.5 size-4 shrink-0 text-fg-subtle transition-transform transition-fast group-hover:translate-x-0.5 group-hover:text-brand"
                aria-hidden="true"
              />
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

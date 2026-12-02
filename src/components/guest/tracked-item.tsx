"use client";

import { ChevronDown } from "lucide-react";
import { useGuest } from "./guest-context";

/** Expandable guide item. Native <details>, so it works without JavaScript. */
export function TrackedItem({
  id,
  title,
  trackAs,
  lang,
  defaultOpen,
  children,
}: {
  id: string;
  title: string;
  /** Stable name for insights (the host's original title), whatever language is shown. */
  trackAs?: string;
  lang?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const { track } = useGuest();
  return (
    <details
      id={`item-${id}`}
      lang={lang}
      open={defaultOpen}
      className="group scroll-mt-20 border-b border-border-subtle last:border-b-0"
      onToggle={(e) => {
        if ((e.currentTarget as HTMLDetailsElement).open) track("open_section", trackAs ?? title);
      }}
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-medium text-fg [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <ChevronDown
          className="size-5 shrink-0 text-fg-subtle transition-transform transition-base group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}

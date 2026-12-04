"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isSectionActive, PLACE_SECTIONS, type PlaceBadges, SectionBadge } from "@/components/app-shell/place-sections";
import { cn } from "@/lib/utils";

/** Section tabs for phones and tablets; on large screens the sidebar shows the same sections. */
export function PropertyTabs({ propertyId, badges }: { propertyId: string; badges?: PlaceBadges }) {
  const pathname = usePathname();
  const base = `/app/properties/${propertyId}`;
  return (
    <nav aria-label="Stedets sider" className="-mx-(--space-gutter) overflow-x-auto px-(--space-gutter) [scrollbar-width:none] lg:hidden">
      <ul className="flex min-w-max gap-1 border-b border-border">
        {PLACE_SECTIONS.map((tab) => {
          const active = isSectionActive(pathname, base, tab.segment);
          return (
            <li key={tab.label}>
              <Link
                href={`${base}${tab.segment}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative -mb-px inline-flex h-10 items-center gap-1.5 border-b-2 px-3 text-sm transition-fast transition-colors",
                  active
                    ? "border-brand font-medium text-fg"
                    : "border-transparent text-fg-muted hover:border-border-strong hover:text-fg",
                )}
              >
                {tab.label}
                <SectionBadge segment={tab.segment} badges={badges} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

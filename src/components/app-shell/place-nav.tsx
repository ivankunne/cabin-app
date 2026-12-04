"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isSectionActive, PLACE_SECTIONS, type PlaceBadges, SectionBadge } from "./place-sections";

type Place = { id: string; name: string; published: boolean; badges: PlaceBadges };

/**
 * Places in the sidebar. The open place expands to its sections, each with a
 * count when something needs the host (today's arrivals, open problems …).
 */
export function PlaceNav({ places }: { places: Place[] }) {
  const pathname = usePathname();
  return (
    <ul className="grid gap-0.5">
      {places.map((place) => {
        const base = `/app/properties/${place.id}`;
        const open = pathname === base || pathname.startsWith(`${base}/`);
        const needsAttention =
          place.badges.arrivalsToday +
            place.badges.departuresToday +
            place.badges.openCleaning +
            place.badges.openGuest +
            place.badges.pendingExtras +
            place.badges.suggestions >
          0;
        return (
          <li key={place.id}>
            <Link
              href={base}
              aria-current={open && pathname === base ? "page" : undefined}
              className={cn(
                "flex min-h-9 items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-fast transition-colors hover:bg-surface-strong/60 hover:text-fg",
                open ? "font-medium text-fg" : "text-fg-muted",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  place.published ? "bg-success" : "border border-fg-subtle",
                )}
              />
              <span className="truncate">{place.name}</span>
              <span className="sr-only">{place.published ? "(publisert)" : "(utkast)"}</span>
              {!open && needsAttention && (
                <span className="ml-auto size-2 shrink-0 rounded-full bg-accent" aria-label="Noe trenger deg her" role="img" />
              )}
            </Link>
            {open && (
              <ul className="mt-0.5 mb-2 ml-3.5 grid gap-0.5 border-l border-border pl-2">
                {PLACE_SECTIONS.map((section) => {
                  const active = isSectionActive(pathname, base, section.segment);
                  const Icon = section.icon;
                  return (
                    <li key={section.segment}>
                      <Link
                        href={`${base}${section.segment}`}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-8 items-center gap-2 rounded-md px-2 py-1 text-sm transition-fast transition-colors hover:bg-surface-strong/60 hover:text-fg",
                          active ? "bg-surface text-fg shadow-xs" : "text-fg-muted",
                        )}
                      >
                        <Icon className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
                        {section.label}
                        <SectionBadge segment={section.segment} badges={place.badges} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

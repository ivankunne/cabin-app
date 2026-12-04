import { CalendarDays, Home, Lightbulb, NotebookText, Settings, Share2, ShoppingBag, Sparkles } from "lucide-react";
import type { PlaceCounts } from "@/lib/data/activity";
import { cn } from "@/lib/utils";

/** The sections of a place, in the order hosts use them. Shared by sidebar and tabs. */
export const PLACE_SECTIONS = [
  { segment: "", label: "Oversikt", icon: Home },
  { segment: "/guide", label: "Guide", icon: NotebookText },
  { segment: "/stays", label: "Bookinger", icon: CalendarDays },
  { segment: "/extras", label: "Tillegg", icon: ShoppingBag },
  { segment: "/cleaning", label: "Renhold", icon: Sparkles },
  { segment: "/share", label: "Del", icon: Share2 },
  { segment: "/insights", label: "Innsikt", icon: Lightbulb },
  { segment: "/details", label: "Innstillinger", icon: Settings },
] as const;

export type PlaceSegment = (typeof PLACE_SECTIONS)[number]["segment"];
export type PlaceBadges = PlaceCounts & { suggestions: number };

export function isSectionActive(pathname: string, base: string, segment: PlaceSegment) {
  if (segment === "") return pathname === base || pathname === `${base}/setup`;
  return pathname === `${base}${segment}` || pathname.startsWith(`${base}${segment}/`);
}

/** Small count next to a section: terracotta when something needs the host. */
export function SectionBadge({ segment, badges }: { segment: PlaceSegment; badges?: PlaceBadges }) {
  if (!badges) return null;
  let text: string | null = null;
  let label = "";
  let attention = false;
  if (segment === "/stays") {
    const today = badges.arrivalsToday + badges.departuresToday;
    if (today > 0) {
      text = `${today} i dag`;
      label = `${today} inn- eller utsjekk i dag`;
      attention = true;
    } else if (badges.upcomingStays > 0) {
      text = String(badges.upcomingStays);
      label = `${badges.upcomingStays} bookinger denne uken`;
    }
  } else if (segment === "/extras" && badges.pendingExtras > 0) {
    text = String(badges.pendingExtras);
    label = `${badges.pendingExtras} forespørsler fra gjester`;
    attention = true;
  } else if (segment === "/cleaning" && badges.openCleaning > 0) {
    text = String(badges.openCleaning);
    label = `${badges.openCleaning} åpne meldinger fra renhold`;
    attention = true;
  } else if (segment === "/insights" && badges.openGuest > 0) {
    text = String(badges.openGuest);
    label = `${badges.openGuest} ting fra gjestene å se på`;
    attention = true;
  } else if (segment === "/guide" && badges.suggestions > 0) {
    text = String(badges.suggestions);
    label = `${badges.suggestions} forslag å se over`;
    attention = true;
  }
  if (!text) return null;
  return (
    <span
      className={cn(
        "ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-medium tabular-nums",
        attention ? "bg-accent-soft text-accent" : "bg-surface-strong text-fg-muted",
      )}
    >
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">({label})</span>
    </span>
  );
}

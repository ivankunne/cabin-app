import { Plus } from "lucide-react";
import { Suspense } from "react";
import { EMPTY_COUNTS, getPlaceCounts } from "@/lib/data/activity";
import { listProperties } from "@/lib/data/properties";
import { NavLink } from "./nav-link";
import { PlaceNav } from "./place-nav";


/** The host's places — streamed in, since it depends on the session. */
export async function SidebarProperties() {
  const [properties, counts] = await Promise.all([listProperties(), getPlaceCounts()]);
  const places = properties.map((p) => ({
    id: p.id,
    name: p.name,
    published: p.status === "published",
    badges: { ...(counts[p.id] ?? EMPTY_COUNTS), suggestions: p.pendingSuggestions },
  }));
  return (
    <div className="grid gap-0.5">
      {/* The open place depends on the URL, which streams in after the shell. */}
      <Suspense fallback={<PlaceNavFallback places={places} />}>
        <PlaceNav places={places} />
      </Suspense>
      <NavLink href="/app/properties/new" exact className="text-fg-subtle">
        <Plus className="size-4" aria-hidden="true" />
        Legg til sted
      </NavLink>
    </div>
  );
}

function PlaceNavFallback({ places }: { places: { id: string; name: string }[] }) {
  return (
    <ul className="grid gap-0.5">
      {places.map((p) => (
        <li key={p.id} className="flex min-h-9 items-center px-2.5 text-sm text-fg-muted">
          <span className="truncate">{p.name}</span>
        </li>
      ))}
    </ul>
  );
}

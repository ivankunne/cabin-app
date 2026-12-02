import { Plus } from "lucide-react";
import { listProperties } from "@/lib/data/properties";
import { NavLink } from "./nav-link";

/** The host's properties — streamed in, since it depends on the session. */
export async function SidebarProperties() {
  const properties = await listProperties();
  return (
    <ul className="grid gap-0.5">
      {properties.map((property) => (
        <li key={property.id}>
          <NavLink href={`/app/properties/${property.id}`}>
            <span
              aria-hidden="true"
              className={
                property.status === "published"
                  ? "size-2 shrink-0 rounded-full bg-success"
                  : "size-2 shrink-0 rounded-full border border-fg-subtle"
              }
            />
            <span className="truncate">{property.name}</span>
            <span className="sr-only">
              {property.status === "published" ? "(publisert)" : "(utkast)"}
            </span>
          </NavLink>
        </li>
      ))}
      <li>
        <NavLink href="/app/properties/new" exact className="text-fg-subtle">
          <Plus className="size-4" aria-hidden="true" />
          Legg til sted
        </NavLink>
      </li>
    </ul>
  );
}

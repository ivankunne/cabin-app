"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { segment: "", label: "Oversikt" },
  { segment: "/guide", label: "Guide" },
  { segment: "/stays", label: "Bookinger" },
  { segment: "/details", label: "Detaljer og bilder" },
  { segment: "/insights", label: "Innsikt" },
  { segment: "/share", label: "Del" },
] as const;

export function PropertyTabs({ propertyId }: { propertyId: string }) {
  const pathname = usePathname();
  const base = `/app/properties/${propertyId}`;
  return (
    <nav aria-label="Stedets sider" className="-mx-(--space-gutter) overflow-x-auto px-(--space-gutter)">
      <ul className="flex min-w-max gap-1 border-b border-border">
        {TABS.map((tab) => {
          const href = `${base}${tab.segment}`;
          const active = tab.segment === "" ? pathname === base || pathname === `${base}/setup` : pathname.startsWith(href);
          return (
            <li key={tab.label}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative -mb-px inline-flex h-10 items-center border-b-2 px-3 text-sm transition-fast transition-colors",
                  active
                    ? "border-brand font-medium text-fg"
                    : "border-transparent text-fg-muted hover:border-border-strong hover:text-fg",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

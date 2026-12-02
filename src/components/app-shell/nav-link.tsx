"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Sidebar link with active state. `exact` limits matching to the href itself. */
export function NavLink({
  href,
  exact,
  children,
  className,
}: {
  href: string;
  exact?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-9 items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-fg-muted transition-fast transition-colors",
        "hover:bg-surface-strong/60 hover:text-fg",
        active && "bg-surface text-fg shadow-xs",
        className,
      )}
    >
      {children}
    </Link>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

type NavLinkProps = {
  href: string;
  /** Limit matching to the href itself (not its children). */
  exact?: boolean;
  children: React.ReactNode;
  className?: string;
};

/**
 * Sidebar link with active state. The pathname is request data, so the active
 * state streams in; the static shell renders the plain link.
 */
export function NavLink(props: NavLinkProps) {
  return (
    <Suspense fallback={<LinkBase {...props} active={false} />}>
      <ActiveNavLink {...props} />
    </Suspense>
  );
}

function ActiveNavLink(props: NavLinkProps) {
  const pathname = usePathname();
  const active = props.exact
    ? pathname === props.href
    : pathname === props.href || pathname.startsWith(`${props.href}/`);
  return <LinkBase {...props} active={active} />;
}

function LinkBase({ href, children, className, active }: NavLinkProps & { active: boolean }) {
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

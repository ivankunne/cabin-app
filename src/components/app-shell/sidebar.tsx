import { Suspense } from "react";
import { CalendarCheck, Users } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { AccountMenu } from "./account-menu";
import { FeedbackButton } from "./feedback-button";
import { NotificationBell } from "./notification-bell";
import { NavLink } from "./nav-link";
import { SidebarProperties } from "./sidebar-properties";

export function SidebarContent() {
  return (
    <div className="flex h-full flex-col gap-6 px-3 py-4">
      <Link href="/app" className="rounded-sm px-2">
        <Logo />
      </Link>
      <nav aria-label="Hovedmeny" className="grid gap-6">
        <div className="grid gap-0.5">
          <NavLink href="/app" exact>
            <CalendarCheck className="size-4 text-fg-subtle" aria-hidden="true" />I dag
          </NavLink>
          <NotificationBell />
          <NavLink href="/app/team">
            <Users className="size-4 text-fg-subtle" aria-hidden="true" />
            Team
          </NavLink>
        </div>
        <div>
          <p className="eyebrow mb-2 px-2.5">Steder</p>
          <Suspense fallback={<SidebarSkeleton />}>
            <SidebarProperties />
          </Suspense>
        </div>
      </nav>
      <div className="mt-auto grid gap-2">
        <FeedbackButton />
        <Suspense fallback={<Skeleton className="h-12" />}>
          <AccountMenu />
        </Suspense>
      </div>
    </div>
  );
}

function SidebarSkeleton() {
  return (
    <div className="grid gap-2 px-2.5" aria-hidden="true">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-5 w-24" />
    </div>
  );
}

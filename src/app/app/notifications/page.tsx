import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { NotificationList } from "@/components/notifications/notification-list";
import { Skeleton } from "@/components/ui/skeleton";
import { listNotifications } from "@/lib/data/notifications";

export const metadata: Metadata = { title: "Varsler" };

export default function NotificationsPage() {
  return (
    <div className="grid max-w-3xl gap-8">
      <PageHeader
        title="Varsler"
        description="Det gjestene og vaskehjelpen melder fra om, og det som skjer med kalenderen. Viktige varsler sendes også på e-post."
      />
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Notifications />
      </Suspense>
    </div>
  );
}

async function Notifications() {
  return <NotificationList notifications={await listNotifications()} />;
}

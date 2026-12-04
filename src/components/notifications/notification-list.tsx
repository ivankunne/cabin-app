"use client";

import { AlertTriangle, CalendarDays, CheckCircle2, Clock, Info, MessageCircleQuestion, Package, ShoppingBag, Star, Wrench } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/actions/notifications";
import { timeAgo } from "@/lib/format";
import { NOTIFICATION_META, type NotificationType } from "@/lib/notifications/types";
import { cn } from "@/lib/utils";

export type NotificationRow = {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  urgent: boolean;
  read_at: string | null;
  created_at: string;
  propertyName: string | null;
};

const ICONS: Record<NotificationType, React.ComponentType<{ className?: string }>> = {
  guest_issue: AlertTriangle,
  guest_missing_info: Info,
  guest_unanswered: MessageCircleQuestion,
  guest_low_rating: Star,
  cleaner_done: CheckCircle2,
  cleaner_issue: Wrench,
  cleaner_restock: Package,
  cleaner_note: Info,
  calendar_new_stays: CalendarDays,
  calendar_sync_failed: AlertTriangle,
  guest_arrival: Clock,
  extra_request: ShoppingBag,
};

const TONE = {
  danger: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning",
  info: "bg-surface-sunken text-brand",
  success: "bg-success-soft text-success",
} as const;

export function NotificationList({ notifications }: { notifications: NotificationRow[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const unread = notifications.filter((n) => !n.read_at);
  const read = notifications.filter((n) => n.read_at);

  const open = (n: NotificationRow) =>
    startTransition(async () => {
      if (!n.read_at) await markNotificationRead(n.id);
      if (n.link) router.push(n.link);
    });

  const Item = ({ n }: { n: NotificationRow }) => {
    const meta = NOTIFICATION_META[n.type];
    const Icon = ICONS[n.type];
    return (
      <li>
        <button
          type="button"
          onClick={() => open(n)}
          disabled={pending}
          className={cn(
            "flex w-full items-start gap-4 px-5 py-4 text-left transition-fast transition-colors hover:bg-surface-sunken/60",
            !n.read_at && "bg-surface",
          )}
        >
          <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full", TONE[meta.tone])} aria-hidden="true">
            <Icon className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className={cn("text-fg", !n.read_at && "font-semibold")}>{n.title}</span>
              {n.urgent && !n.read_at && (
                <span className="rounded-full bg-accent-soft px-1.5 py-0.5 text-xs font-medium text-accent">Viktig</span>
              )}
            </span>
            {n.body && <span className="mt-1 line-clamp-2 block text-sm text-fg-muted">«{n.body}»</span>}
            <span className="mt-1 block text-xs text-fg-subtle">
              {meta.label}
              {n.propertyName && ` · ${n.propertyName}`} · {timeAgo(n.created_at)}
            </span>
          </span>
          {!n.read_at && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-accent" aria-label="Ulest" />}
        </button>
      </li>
    );
  };

  if (notifications.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border-strong p-10 text-center">
        <p className="font-display text-xl text-fg">Ingen varsler ennå</p>
        <p className="mx-auto mt-2 max-w-md text-fg-muted">
          Her dukker det opp når en gjest melder fra om noe, når guiden mangler et svar, når vaskehjelpen rapporterer, og
          når nye bookinger kommer inn fra kalenderen.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-8">
      {unread.length > 0 && (
        <section aria-labelledby="unread-heading">
          <div className="flex items-center justify-between gap-4">
            <h2 id="unread-heading" className="font-medium text-fg">
              Nye ({unread.length})
            </h2>
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await markAllNotificationsRead();
                  if (!result.ok) toast.error(result.message);
                })
              }
            >
              Marker alle som lest
            </Button>
          </div>
          <ul className="mt-3 divide-y divide-border-subtle overflow-hidden rounded-xl border border-border">
            {unread.map((n) => (
              <Item key={n.id} n={n} />
            ))}
          </ul>
        </section>
      )}
      {read.length > 0 && (
        <section aria-labelledby="read-heading">
          <h2 id="read-heading" className="font-medium text-fg-muted">
            Tidligere
          </h2>
          <ul className="mt-3 divide-y divide-border-subtle overflow-hidden rounded-xl border border-border bg-bg">
            {read.map((n) => (
              <Item key={n.id} n={n} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

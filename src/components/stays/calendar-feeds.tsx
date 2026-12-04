"use client";

import { AlertTriangle, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { describedBy, Field } from "@/components/form/field";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addCalendarFeed, removeCalendarFeed, syncCalendarFeed } from "@/lib/actions/stays";
import { timeAgo } from "@/lib/format";

type Feed = { id: string; label: string; url: string; last_synced_at: string | null; last_error: string | null };

export function CalendarFeeds({ propertyId, feeds }: { propertyId: string; feeds: Feed[] }) {
  const [adding, setAdding] = useState(feeds.length === 0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  return (
    <div className="grid gap-4">
      {feeds.length > 0 && (
        <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
          {feeds.map((feed) => (
            <FeedRow key={feed.id} feed={feed} />
          ))}
        </ul>
      )}

      {adding ? (
        <form
          className="grid gap-4 rounded-lg border border-border bg-surface p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const formEl = e.currentTarget;
            const form = new FormData(formEl);
            startTransition(async () => {
              const result = await addCalendarFeed(propertyId, { label: form.get("label"), url: form.get("url") });
              if (!result.ok) {
                setErrors(result.fieldErrors ?? { _form: result.message });
                return;
              }
              setErrors({});
              formEl.reset();
              setAdding(false);
              if (result.data.error) toast.error(result.data.error);
              else
                toast.success(
                  result.data.added === 0
                    ? "Kalenderen er koblet til. Ingen kommende bookinger ennå."
                    : `Kalenderen er koblet til – ${result.data.added} ${result.data.added === 1 ? "booking" : "bookinger"} hentet.`,
                );
            });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
            <Field id="feed-label" label="Navn" error={errors.label}>
              <Input
                id="feed-label"
                name="label"
                maxLength={60}
                placeholder="Airbnb"
                required
                aria-invalid={Boolean(errors.label)}
                aria-describedby={describedBy("feed-label", { error: errors.label })}
              />
            </Field>
            <Field
              id="feed-url"
              label="Kalenderlenke (iCal)"
              error={errors.url}
              hint={
                <>
                  Airbnb: Kalender → Tilgjengelighet → Koble til kalendere → Eksporter. Booking.com: Priser og tilgjengelighet →
                  Synkroniser kalendere → Eksporter.
                </>
              }
            >
              <Input
                id="feed-url"
                name="url"
                type="url"
                inputMode="url"
                required
                placeholder="https://www.airbnb.no/calendar/ical/…"
                aria-invalid={Boolean(errors.url)}
                aria-describedby={describedBy("feed-url", { hint: true, error: errors.url })}
              />
            </Field>
          </div>
          {errors._form && (
            <p role="alert" className="text-sm font-medium text-danger">
              {errors._form}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Koble til
            </Button>
            {feeds.length > 0 && (
              <Button type="button" variant="ghost" onClick={() => setAdding(false)}>
                Avbryt
              </Button>
            )}
          </div>
        </form>
      ) : (
        <div>
          <Button variant="outline" onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" /> Koble til en kalender til
          </Button>
        </div>
      )}
    </div>
  );
}

function FeedRow({ feed }: { feed: Feed }) {
  const [pending, startTransition] = useTransition();
  const [confirm, setConfirm] = useState(false);
  let host = "";
  try {
    host = new URL(feed.url).hostname.replace(/^www\./, "");
  } catch {}

  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-medium text-fg">
          {feed.label} <span className="text-sm font-normal text-fg-subtle">· {host}</span>
        </p>
        {feed.last_error ? (
          <p className="mt-0.5 flex items-start gap-1.5 text-sm text-danger">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {feed.last_error}
          </p>
        ) : (
          <p className="text-sm text-fg-subtle">
            {feed.last_synced_at ? `Oppdatert ${timeAgo(feed.last_synced_at)}` : "Ikke synkronisert ennå"} · hentes automatisk
            hver time
          </p>
        )}
      </div>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await syncCalendarFeed(feed.id);
            if (!result.ok) toast.error(result.message);
            else toast.success(result.data.added > 0 ? `${result.data.added} nye bookinger` : "Kalenderen er oppdatert");
          })
        }
      >
        <RefreshCw className={pending ? "animate-spin" : undefined} aria-hidden="true" /> Oppdater nå
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label={`Fjern ${feed.label}`} onClick={() => setConfirm(true)}>
        <Trash2 aria-hidden="true" />
      </Button>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Fjerne {feed.label}?</AlertDialogTitle>
            <AlertDialogDescription>
              Bookingene som er hentet fra denne kalenderen, fjernes også, og gjestelenkene deres slutter å virke.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await removeCalendarFeed(feed.id);
                  if (!result.ok) toast.error(result.message);
                  setConfirm(false);
                })
              }
            >
              Fjern kalenderen
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}

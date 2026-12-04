"use client";

import { AlertTriangle, Check, ClipboardPaste, Loader2, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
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
import { Label } from "@/components/ui/label";
import { addCalendarFeed, removeCalendarFeed, syncCalendarFeed } from "@/lib/actions/stays";
import { isAllowedCalendarUrl } from "@/lib/calendar/ical";
import { detectPlatform, PLATFORMS, type Platform, type PlatformKey, platformByKey } from "@/lib/calendar/platforms";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

type Feed = { id: string; label: string; url: string; last_synced_at: string | null; last_error: string | null };

export function CalendarFeeds({ propertyId, feeds }: { propertyId: string; feeds: Feed[] }) {
  const [connecting, setConnecting] = useState(feeds.length === 0);

  return (
    <div className="grid gap-4">
      {feeds.length > 0 && (
        <ul className="divide-y divide-border-subtle rounded-xl border border-border bg-surface">
          {feeds.map((feed) => (
            <FeedRow key={feed.id} feed={feed} />
          ))}
        </ul>
      )}
      {connecting ? (
        <ConnectCalendar
          propertyId={propertyId}
          existing={feeds.map((f) => f.label)}
          onDone={() => setConnecting(false)}
          canCancel={feeds.length > 0}
        />
      ) : (
        <div>
          <Button variant="outline" onClick={() => setConnecting(true)}>
            <Plus aria-hidden="true" /> Koble til en kalender til
          </Button>
        </div>
      )}
    </div>
  );
}

function PlatformBadge({ platform, className }: { platform: Platform; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg font-display text-lg", platform.tone, className)}
    >
      {platform.name.charAt(0)}
    </span>
  );
}

/** Pick the platform → follow three short steps → paste the link → done. */
function ConnectCalendar({
  propertyId,
  existing,
  onDone,
  canCancel,
}: {
  propertyId: string;
  existing: string[];
  onDone: () => void;
  canCancel: boolean;
}) {
  const [platformKey, setPlatformKey] = useState<PlatformKey | null>(null);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const platform = platformKey ? platformByKey(platformKey) : null;
  const trimmed = url.trim();
  const valid = isAllowedCalendarUrl(trimmed);

  const onUrl = (value: string) => {
    setUrl(value);
    setError(null);
    // Pasting an Airbnb link while "Booking.com" is chosen just switches it.
    const detected = detectPlatform(value);
    if (detected && detected !== "other" && detected !== platformKey) setPlatformKey(detected);
  };

  const paste = async () => {
    try {
      onUrl(await navigator.clipboard.readText());
    } catch {
      document.getElementById("feed-url")?.focus();
    }
  };

  const label = (() => {
    const base = platform && platform.key !== "other" ? platform.name : "Kalender";
    let name = base;
    for (let n = 2; existing.includes(name); n++) name = `${base} ${n}`;
    return name;
  })();

  const connect = () =>
    startTransition(async () => {
      const result = await addCalendarFeed(propertyId, { label, url: trimmed });
      if (!result.ok) {
        setError(result.fieldErrors?.url ?? result.message);
        return;
      }
      if (result.data.error) {
        setError(result.data.error);
        return;
      }
      const n = result.data.added;
      toast.success(
        n === 0
          ? `${label} er koblet til. Nye bookinger dukker opp av seg selv.`
          : `${label} er koblet til – ${n} ${n === 1 ? "booking" : "bookinger"} hentet.`,
      );
      setUrl("");
      setPlatformKey(null);
      onDone();
    });

  return (
    <div className="rounded-xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-medium text-fg">{platform ? `Koble til ${platform.name}` : "Hvor tar du imot bookinger?"}</h3>
          <p className="mt-0.5 text-sm text-fg-muted">
            {platform
              ? "Det tar under ett minutt, og du gjør det bare én gang."
              : "Velg plattformen, så viser vi hvor du finner lenken."}
          </p>
        </div>
        {(platform || canCancel) && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={platform ? "Velg en annen plattform" : "Lukk"}
            onClick={() => (platform ? setPlatformKey(null) : onDone())}
          >
            <X aria-hidden="true" />
          </Button>
        )}
      </div>

      {!platform ? (
        <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {PLATFORMS.map((p) => (
            <li key={p.key}>
              <button
                type="button"
                onClick={() => setPlatformKey(p.key)}
                className="flex w-full items-center gap-3 rounded-lg border border-border bg-bg p-3 text-left text-sm font-medium text-fg transition-fast transition-colors hover:border-brand"
              >
                <PlatformBadge platform={p} />
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <form
          className="mt-5 grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) connect();
            else setError("Lenken ser ikke ut som en kalenderlenke. Kopier den på nytt fra steg " + platform.steps.length + ".");
          }}
        >
          <ol className="grid gap-3">
            {platform.steps.map((step, i) => (
              <li key={step} className="flex items-start gap-3 text-sm text-fg">
                <span
                  aria-hidden="true"
                  className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand"
                >
                  {i + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
            <li className="flex items-start gap-3 text-sm text-fg">
              <span
                aria-hidden="true"
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-on-brand"
              >
                {platform.steps.length + 1}
              </span>
              <span className="pt-0.5 font-medium">Lim inn lenken her:</span>
            </li>
          </ol>

          {platform.note && (
            <p className="rounded-md bg-surface-sunken px-3 py-2.5 text-sm text-fg-muted">{platform.note}</p>
          )}

          <div className="grid gap-1.5">
            <Label htmlFor="feed-url" className="sr-only">
              Kalenderlenke fra {platform.name}
            </Label>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Input
                  id="feed-url"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  value={url}
                  onChange={(e) => onUrl(e.target.value)}
                  placeholder={platform.placeholder}
                  aria-invalid={Boolean(error)}
                  aria-describedby="feed-url-status"
                  className={cn("pr-9", valid && "border-success")}
                />
                {valid && (
                  <Check className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-success" aria-hidden="true" />
                )}
              </div>
              <Button type="button" variant="outline" onClick={paste}>
                <ClipboardPaste aria-hidden="true" /> Lim inn
              </Button>
            </div>
            <p id="feed-url-status" role={error ? "alert" : undefined} className={cn("text-sm", error ? "text-danger" : "text-fg-subtle")}>
              {error ??
                (valid
                  ? "Ser riktig ut."
                  : trimmed
                    ? "Lenken må komme fra Airbnb, Booking.com, Vrbo, Google eller et bookingsystem, og starte med https://."
                    : "Vi henter bare datoene – plattformene deler ikke gjestenes navn.")}
            </p>
          </div>

          <div>
            <Button type="submit" size="lg" disabled={pending || !trimmed}>
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {pending ? "Henter bookinger …" : `Koble til ${platform.name}`}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function FeedRow({ feed }: { feed: Feed }) {
  const [pending, startTransition] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const platform = platformByKey(detectPlatform(feed.url) ?? "other");

  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <PlatformBadge platform={platform} />
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-medium text-fg">{feed.label}</p>
        {feed.last_error ? (
          <p className="mt-0.5 flex items-start gap-1.5 text-sm text-danger">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {feed.last_error}
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-sm text-fg-subtle">
            <span className="size-2 rounded-full bg-success" aria-hidden="true" />
            {feed.last_synced_at ? `Synkronisert ${timeAgo(feed.last_synced_at)}` : "Venter på første synkronisering"} ·
            oppdateres hver time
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
            else toast.success(result.data.added > 0 ? `${result.data.added} nye bookinger` : "Alt er oppdatert");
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
            <AlertDialogTitle>Koble fra {feed.label}?</AlertDialogTitle>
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
              Koble fra
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}

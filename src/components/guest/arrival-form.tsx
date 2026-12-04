"use client";

import { Clock, Loader2 } from "lucide-react";
import { useState } from "react";
import { guestDictionary } from "@/lib/i18n/guest-dictionary";
import { useGuest } from "./guest-context";

/** "When will you arrive?" — the answer goes straight to the host. */
export function ArrivalForm({
  initialTime,
  initialGuests,
  maxGuests,
  checkInTime,
}: {
  initialTime: string | null;
  initialGuests: number | null;
  maxGuests: number | null;
  checkInTime: string | null;
}) {
  const { stayToken, locale, preview } = useGuest();
  const t = guestDictionary(locale);
  const [saved, setSaved] = useState(initialTime ? { time: initialTime, guests: initialGuests ?? 1 } : null);
  const [editing, setEditing] = useState(!initialTime);
  const [time, setTime] = useState(initialTime ?? checkInTime ?? "15:00");
  const [guests, setGuests] = useState(initialGuests ?? Math.min(maxGuests ?? 2, 2));
  const [state, setState] = useState<"idle" | "sending" | "failed">("idle");

  if (!stayToken) return null;

  if (saved && !editing) {
    return (
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-success-soft px-3 py-2.5 text-sm text-success">
        <Clock className="size-4 shrink-0" aria-hidden="true" />
        <span className="flex-1">{t.arrivalSaved.replace("{time}", saved.time).replace("{guests}", String(saved.guests))}</span>
        <button type="button" onClick={() => setEditing(true)} className="font-medium underline underline-offset-4">
          {t.arrivalChange}
        </button>
      </p>
    );
  }

  return (
    <form
      className="grid gap-3 rounded-md border border-border bg-bg p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        const ok =
          preview ||
          (await fetch(`/api/stay/${stayToken}/arrival`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ time, guests }),
          })
            .then((r) => r.ok)
            .catch(() => false));
        if (!ok) {
          setState("failed");
          return;
        }
        setSaved({ time, guests });
        setEditing(false);
        setState("idle");
      }}
    >
      <div>
        <p className="font-medium text-fg">{t.arrivalAsk}</p>
        <p className="text-sm text-fg-subtle">{t.arrivalHint}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-sm text-fg-muted">
          {t.arrivalTimeLabel}
          <input
            type="time"
            step={900}
            required
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="h-11 rounded-md border border-border-input bg-surface px-3 text-base text-fg"
          />
        </label>
        <label className="grid gap-1 text-sm text-fg-muted">
          {t.guestsLabel}
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={maxGuests ?? 50}
            required
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value))}
            className="h-11 rounded-md border border-border-input bg-surface px-3 text-base text-fg"
          />
        </label>
      </div>
      {state === "failed" && (
        <p role="alert" className="text-sm text-danger">
          {t.sendFailed}
        </p>
      )}
      <div>
        <button
          type="submit"
          disabled={state === "sending"}
          className="inline-flex h-11 items-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand transition-fast transition-colors hover:bg-brand-hover disabled:opacity-60"
        >
          {state === "sending" && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {t.arrivalSend}
        </button>
      </div>
    </form>
  );
}

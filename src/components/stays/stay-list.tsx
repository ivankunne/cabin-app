"use client";

import { CalendarDays, ChevronDown, EyeOff, ExternalLink, Loader2, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { CopyButton } from "@/components/common/copy-button";
import { ShareButton } from "@/components/common/share-button";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { deleteStay, setStayIgnored, updateStayGuestName } from "@/lib/actions/stays";
import { guestMessage, type MessageInput } from "@/lib/domain/messages";
import { nights, stayPhase, stayRange } from "@/lib/domain/stays";
import { cn } from "@/lib/utils";
import { MessageTemplates } from "./message-templates";

export type StayRow = {
  id: string;
  token: string;
  guest_name: string | null;
  check_in: string;
  check_out: string;
  source: string;
  feedLabel: string | null;
  arrival_eta?: string | null;
  guest_count?: number | null;
};

const PHASE = {
  active: { label: "Nå", className: "bg-success-soft text-success" },
  upcoming: { label: "Kommer", className: "bg-surface-sunken text-fg-muted" },
  past: { label: "Ferdig", className: "bg-surface-sunken text-fg-subtle" },
} as const;

export function StayList({
  stays,
  today,
  siteUrl,
  message,
}: {
  stays: StayRow[];
  today: string;
  siteUrl: string;
  message: Omit<MessageInput, "link" | "guestName">;
}) {
  return (
    <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
      {stays.map((stay) => (
        <StayItem key={stay.id} stay={stay} today={today} siteUrl={siteUrl} message={message} />
      ))}
    </ul>
  );
}

function StayItem({
  stay,
  today,
  siteUrl,
  message,
}: {
  stay: StayRow;
  today: string;
  siteUrl: string;
  message: Omit<MessageInput, "link" | "guestName">;
}) {
  const [showMessages, setShowMessages] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [pending, startTransition] = useTransition();
  const phase = stayPhase(stay.check_in, stay.check_out, today);
  const link = `${siteUrl}/s/${stay.token}`;
  const n = nights(stay.check_in, stay.check_out);
  const name = stay.guest_name ?? (stay.feedLabel ? `Gjest fra ${stay.feedLabel}` : "Gjest");

  return (
    <li className={cn("grid gap-3 px-4 py-4", phase === "past" && "opacity-70")}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-56">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", PHASE[phase].className)}>{PHASE[phase].label}</span>
            {stay.feedLabel && (
              <span className="inline-flex items-center gap-1 text-xs text-fg-subtle">
                <CalendarDays className="size-3.5" aria-hidden="true" /> {stay.feedLabel}
              </span>
            )}
          </div>
          <InlineName
            stayId={stay.id}
            value={stay.guest_name}
            placeholder={name}
            editing={renaming}
            onEditingChange={setRenaming}
          />
          <p className="text-sm text-fg-muted">
            {stayRange(stay.check_in, stay.check_out)} · {n} {n === 1 ? "natt" : "netter"}
            {stay.arrival_eta && (
              <span className="font-medium text-fg">
                {" "}
                · kommer ca. {stay.arrival_eta}
                {stay.guest_count ? ` (${stay.guest_count} ${stay.guest_count === 1 ? "gjest" : "gjester"})` : ""}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {phase !== "past" && (
            <ShareButton
              size="sm"
              label="Send"
              title={message.propertyName}
              text={guestMessage(phase === "active" ? "arrival" : "before", "nb", { ...message, link, guestName: stay.guest_name })}
              aria-label={`Send lenke og melding til ${name}`}
            />
          )}
          <CopyButton value={link} size="sm" label="Kopier lenke" />
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={showMessages}
            onClick={() => setShowMessages((v) => !v)}
          >
            Meldinger
            <ChevronDown className={cn("transition-transform transition-fast", showMessages && "rotate-180")} aria-hidden="true" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Flere valg for ${name}`} disabled={pending}>
                {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <MoreHorizontal aria-hidden="true" />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <a href={link} target="_blank" rel="noreferrer">
                  <ExternalLink aria-hidden="true" /> Åpne gjestens guide
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setRenaming(true)}>
                <Pencil aria-hidden="true" /> {stay.guest_name ? "Endre navn" : "Legg til navn"}
              </DropdownMenuItem>
              {stay.source === "ical" && (
                <DropdownMenuItem
                  onSelect={() =>
                    startTransition(async () => {
                      const result = await setStayIgnored(stay.id, true);
                      if (!result.ok) toast.error(result.message);
                      else
                        toast("Skjult – datoene hentes ikke inn som booking igjen.", {
                          action: { label: "Angre", onClick: () => void setStayIgnored(stay.id, false) },
                        });
                    })
                  }
                >
                  <EyeOff aria-hidden="true" /> Ikke en booking – skjul
                </DropdownMenuItem>
              )}
              {stay.source === "manual" && (
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() =>
                    startTransition(async () => {
                      const result = await deleteStay(stay.id);
                      if (!result.ok) toast.error(result.message);
                      else toast("Bookingen er slettet, og lenken virker ikke lenger.");
                    })
                  }
                >
                  <Trash2 aria-hidden="true" /> Slett booking
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {showMessages && (
        <MessageTemplates
          className="rounded-md bg-surface-sunken p-4"
          input={{ ...message, link, guestName: stay.guest_name }}
        />
      )}
    </li>
  );
}

/** Click the name to edit it in place; Enter saves, Escape cancels. */
function InlineName({
  stayId,
  value,
  placeholder,
  editing,
  onEditingChange,
}: {
  stayId: string;
  value: string | null;
  placeholder: string;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
}) {
  const [pending, startTransition] = useTransition();
  const cancelled = useRef(false);
  const save = (next: string) => {
    onEditingChange(false);
    if (next.trim() === (value ?? "")) return;
    startTransition(async () => {
      const result = await updateStayGuestName(stayId, next);
      if (!result.ok) toast.error(result.message);
    });
  };

  if (editing) {
    return (
      <Input
        autoFocus
        defaultValue={value ?? ""}
        maxLength={120}
        placeholder="f.eks. familien Hansen"
        aria-label="Gjestens navn"
        className="mt-1 h-8 max-w-xs"
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          }
          if (e.key === "Escape") {
            cancelled.current = true;
            e.currentTarget.blur();
          }
        }}
        onBlur={(e) => {
          if (cancelled.current) {
            cancelled.current = false;
            onEditingChange(false);
            return;
          }
          save(e.currentTarget.value);
        }}
      />
    );
  }
  return (
    <button
      type="button"
      onClick={() => onEditingChange(true)}
      className={cn(
        "group/name mt-1 inline-flex max-w-full items-center gap-1.5 truncate rounded-sm text-left font-medium hover:text-brand",
        value ? "text-fg" : "text-fg-muted",
      )}
    >
      <span className="truncate">{pending ? "Lagrer …" : (value ?? placeholder)}</span>
      <span className="sr-only">{value ? " – endre navn" : " – legg til navn"}</span>
      <Pencil className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover/name:opacity-100 group-focus-visible/name:opacity-100" aria-hidden="true" />
    </button>
  );
}

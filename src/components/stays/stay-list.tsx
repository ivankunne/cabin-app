"use client";

import { CalendarDays, ChevronDown, ExternalLink, Loader2, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CopyButton } from "@/components/common/copy-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteStay, updateStayGuestName } from "@/lib/actions/stays";
import type { MessageInput } from "@/lib/domain/messages";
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
          <p className={cn("mt-1 truncate font-medium", stay.guest_name ? "text-fg" : "text-fg-muted")}>{name}</p>
          <p className="text-sm text-fg-muted">
            {stayRange(stay.check_in, stay.check_out)} · {n} {n === 1 ? "natt" : "netter"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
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
      <RenameDialog
        open={renaming}
        onOpenChange={setRenaming}
        initial={stay.guest_name ?? ""}
        onSave={(value) =>
          startTransition(async () => {
            const result = await updateStayGuestName(stay.id, value);
            if (!result.ok) toast.error(result.message);
            else setRenaming(false);
          })
        }
        pending={pending}
      />
    </li>
  );
}

function RenameDialog({
  open,
  onOpenChange,
  initial,
  onSave,
  pending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: string;
  onSave: (value: string) => void;
  pending: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Gjestens navn</DialogTitle>
          <DialogDescription>Vises som «Velkommen, …» øverst i gjestens guide.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSave(String(new FormData(e.currentTarget).get("guestName") ?? ""));
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="rename-guest">Navn</Label>
            <Input id="rename-guest" name="guestName" defaultValue={initial} maxLength={120} placeholder="f.eks. familien Hansen" />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Avbryt
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Lagre
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

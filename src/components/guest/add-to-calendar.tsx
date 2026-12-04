"use client";

import { CalendarPlus } from "lucide-react";
import { guestDictionary } from "@/lib/i18n/guest-dictionary";
import { useGuest } from "./guest-context";

const escapeIcs = (text: string) => text.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
const compactDate = (iso: string) => iso.replaceAll("-", "");
const compactTime = (time: string) => `${time.replace(":", "").slice(0, 4)}00`;

/**
 * Downloads the stay as a calendar event (.ics) — phones offer to add it to
 * the guest's calendar, with the address and the guide link included.
 */
export function AddToCalendar({
  propertyName,
  address,
  checkIn,
  checkOut,
  checkInTime,
  checkOutTime,
}: {
  propertyName: string;
  address: string | null;
  checkIn: string;
  checkOut: string;
  checkInTime: string | null;
  checkOutTime: string | null;
}) {
  const { locale } = useGuest();
  const t = guestDictionary(locale);

  const download = () => {
    // Local ("floating") times: the stay happens where the place is.
    const start = checkInTime ? `DTSTART:${compactDate(checkIn)}T${compactTime(checkInTime)}` : `DTSTART;VALUE=DATE:${compactDate(checkIn)}`;
    const end = checkOutTime
      ? `DTEND:${compactDate(checkOut)}T${compactTime(checkOutTime)}`
      : `DTEND;VALUE=DATE:${compactDate(checkOut)}`;
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Hostwell//Stay//EN",
      "BEGIN:VEVENT",
      `UID:${compactDate(checkIn)}-${location.pathname.split("/")[2]}@hostwell`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
      start,
      end,
      `SUMMARY:${escapeIcs(`${t.stayEventTitle} ${propertyName}`)}`,
      ...(address ? [`LOCATION:${escapeIcs(address)}`] : []),
      `DESCRIPTION:${escapeIcs(location.href)}`,
      `URL:${location.href}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${propertyName.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <button
      type="button"
      onClick={download}
      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-bg px-3 text-sm font-medium text-fg transition-fast transition-colors hover:border-brand"
    >
      <CalendarPlus className="size-4 text-brand" aria-hidden="true" /> {t.addToCalendar}
    </button>
  );
}

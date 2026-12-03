"use client";

import { CloudOff, DownloadCloud } from "lucide-react";
import { guestDictionary } from "@/lib/i18n/guest-dictionary";
import { useGuest, useOnline } from "./guest-context";

/** Shown at the top while the device is offline. */
export function OfflineBanner() {
  const { locale } = useGuest();
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="sticky top-0 z-(--z-header) flex items-center justify-center gap-2 bg-fg px-4 py-2 text-center text-sm text-fg-inverse">
      <CloudOff className="size-4 shrink-0" aria-hidden="true" />
      {guestDictionary(locale).offlineBanner}
    </div>
  );
}

/** Reassurance in the footer once the guide is stored on the device. */
export function SavedOfflineNote() {
  const { locale, savedOffline } = useGuest();
  if (!savedOffline) return null;
  return (
    <p className="flex items-center gap-1.5">
      <DownloadCloud className="size-4 shrink-0 text-brand" aria-hidden="true" />
      {guestDictionary(locale).savedOffline}
    </p>
  );
}

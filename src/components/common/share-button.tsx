"use client";

import { Check, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/**
 * Opens the phone's share sheet (Messenger, WhatsApp, SMS, the Airbnb app …)
 * with a ready message. Where sharing isn't available (most desktops), it
 * copies the message instead.
 */
export function ShareButton({
  text,
  title,
  label = "Send",
  onShared,
  ...props
}: {
  text: string;
  title?: string;
  label?: string;
  /** Called after the share sheet completed or the text was copied. */
  onShared?: () => void;
} & Omit<React.ComponentProps<typeof Button>, "onClick">) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      {...props}
      onClick={async () => {
        if (typeof navigator.share === "function") {
          try {
            await navigator.share({ title, text });
            onShared?.();
            return;
          } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") return;
          }
        }
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
          onShared?.();
          toast.success("Meldingen er kopiert – lim den inn der du skriver til gjesten.");
        } catch {
          toast.error("Kunne ikke dele. Marker teksten og kopier manuelt.");
        }
      }}
    >
      {copied ? <Check aria-hidden="true" /> : <Send aria-hidden="true" />}
      <span aria-live="polite">{copied ? "Kopiert" : label}</span>
    </Button>
  );
}

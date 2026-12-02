"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { guestDictionary } from "@/lib/i18n/guest-dictionary";
import { useGuest } from "./guest-context";
import { sendFeedback } from "./send-feedback";

export function MissingInfo({ context }: { context: string }) {
  const { slug, locale, preview, getSessionId } = useGuest();
  const t = guestDictionary(locale);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const submit = async () => {
    if (!message.trim()) return;
    setState("sending");
    const ok = preview || (await sendFeedback(slug, { sessionId: getSessionId(), kind: "missing_info", message, context }));
    setState(ok ? "sent" : "failed");
    if (ok) {
      setMessage("");
      setTimeout(() => {
        setOpen(false);
        setState("idle");
      }, 1600);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 text-sm text-fg-subtle underline decoration-border-strong underline-offset-4 hover:text-fg"
      >
        {t.missingQuestion}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-bg">
          <DialogHeader>
            <DialogTitle className="font-display-tight text-xl font-normal">{t.missingTitle}</DialogTitle>
            <DialogDescription>{t.missingDescription}</DialogDescription>
          </DialogHeader>
          {state === "sent" ? (
            <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-success">
              {t.thanks}
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
              className="grid gap-4"
            >
              <Textarea
                aria-label={t.missingTitle}
                value={message}
                maxLength={2000}
                rows={4}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t.missingPlaceholder}
                autoFocus
              />
              {state === "failed" && (
                <p role="alert" className="text-sm text-danger">
                  {t.sendFailed}
                </p>
              )}
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  {t.cancel}
                </Button>
                <Button type="submit" disabled={!message.trim() || state === "sending"}>
                  {state === "sending" && <Loader2 className="animate-spin" aria-hidden="true" />}
                  {t.send}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

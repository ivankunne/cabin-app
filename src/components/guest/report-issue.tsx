"use client";

import { Camera, Loader2, Wrench, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { resizeImage } from "@/lib/client/files";
import { guestDictionary } from "@/lib/i18n/guest-dictionary";
import { useGuest } from "./guest-context";
import { sendFeedback } from "./send-feedback";

/**
 * "Something not working?" — a guest tells the host right away, optionally
 * with a photo. The host gets an urgent notification (and email).
 */
export function ReportIssue() {
  const { slug, locale, preview, getSessionId, panel, setPanel } = useGuest();
  const t = guestDictionary(locale);
  const input = useRef<HTMLInputElement>(null);
  const open = panel === "report";
  const setOpen = (next: boolean) => setPanel(next ? "report" : null);
  const [message, setMessage] = useState("");
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const pickPhoto = async (file: File) => {
    try {
      const { blob } = await resizeImage(file, 1600, 0.82);
      setPhoto((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { blob, url: URL.createObjectURL(blob) };
      });
    } catch {
      setPhoto(null);
    }
  };

  const submit = async () => {
    if (!message.trim()) return;
    setState("sending");
    if (preview) {
      setState("sent");
      return;
    }
    let photoPath: string | undefined;
    if (photo) {
      const form = new FormData();
      form.append("photo", photo.blob, "photo.jpg");
      const res = await fetch(`/api/guest/${slug}/photo`, { method: "POST", body: form }).catch(() => null);
      if (res?.ok) photoPath = ((await res.json()) as { path: string }).path;
    }
    const ok = await sendFeedback(slug, { sessionId: getSessionId(), kind: "issue", message, photoPath });
    setState(ok ? "sent" : "failed");
  };

  const reset = (next: boolean) => {
    setOpen(next);
    if (!next && state === "sent") {
      setMessage("");
      setPhoto(null);
      setState("idle");
    }
  };

  return (
    <section aria-label={t.reportCta} className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent" aria-hidden="true">
          <Wrench className="size-5" />
        </span>
        <div>
          <p className="font-medium text-fg">{t.reportCta}</p>
          <p className="text-sm text-fg-muted">{t.reportHint}</p>
        </div>
      </div>
      <Button variant="outline" onClick={() => setOpen(true)}>
        {t.reportButton}
      </Button>

      <Dialog open={open} onOpenChange={reset}>
        <DialogContent className="bg-bg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-normal">{t.reportTitle}</DialogTitle>
            <DialogDescription>{t.reportDescription}</DialogDescription>
          </DialogHeader>
          {state === "sent" ? (
            <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-success">
              {t.reportSent}
            </p>
          ) : (
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <Textarea
                aria-label={t.reportTitle}
                value={message}
                maxLength={2000}
                rows={4}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t.reportPlaceholder}
                autoFocus
              />
              <input
                ref={input}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void pickPhoto(file);
                  e.target.value = "";
                }}
              />
              {photo ? (
                <div className="relative w-40 overflow-hidden rounded-md">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                  <img src={photo.url} alt="" className="aspect-[4/3] w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhoto(null)}
                    aria-label={t.removePhoto}
                    className="absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full bg-fg/80 text-fg-inverse"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div>
                  <Button type="button" variant="ghost" onClick={() => input.current?.click()}>
                    <Camera aria-hidden="true" /> {t.addPhoto}
                  </Button>
                </div>
              )}
              {state === "failed" && (
                <p role="alert" className="text-sm text-danger">
                  {t.sendFailed}
                </p>
              )}
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => reset(false)}>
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
    </section>
  );
}

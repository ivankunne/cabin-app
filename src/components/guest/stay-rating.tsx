"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { guestDictionary } from "@/lib/i18n/guest-dictionary";
import { cn } from "@/lib/utils";
import { useGuest } from "./guest-context";
import { sendFeedback } from "./send-feedback";

/** One tap to rate; a comment is optional and never required. */
export function StayRating() {
  const { slug, locale, preview, getSessionId } = useGuest();
  const t = guestDictionary(locale);
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const submit = async (withComment: boolean) => {
    if (!rating) return;
    setState("sending");
    const ok =
      preview ||
      (await sendFeedback(slug, {
        sessionId: getSessionId(),
        kind: "stay_rating",
        rating,
        message: withComment ? comment.trim() || undefined : undefined,
      }));
    setState(ok ? "sent" : "failed");
  };

  if (state === "sent") {
    return (
      <p role="status" className="font-display-tight text-xl text-brand">
        {t.rateThanks}
      </p>
    );
  }

  return (
    <div className="grid gap-4">
      <fieldset>
        <legend className="font-display-tight text-2xl text-fg">{t.rateTitle}</legend>
        <p className="mt-1 text-sm text-fg-subtle">{t.rateHint}</p>
        <div className="mt-4 grid grid-cols-5 gap-1.5">
          {t.rateLabels.map((label, index) => {
            const value = index + 1;
            const selected = rating === value;
            return (
              <label
                key={value}
                className={cn(
                  "flex min-h-16 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md border px-1 py-2 text-center transition-fast transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
                  selected ? "border-brand bg-brand text-on-brand" : "border-border bg-surface text-fg hover:border-brand",
                )}
              >
                <input
                  type="radio"
                  name="stay-rating"
                  value={value}
                  checked={selected}
                  onChange={() => setRating(value)}
                  className="sr-only"
                />
                <span className="font-display-tight text-xl">{value}</span>
                <span className={cn("text-xs leading-tight", selected ? "text-on-brand" : "text-fg-subtle")}>
                  {label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {rating !== null && (
        <form
          className="grid gap-3 animate-in fade-in-0 duration-(--duration-base)"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(true);
          }}
        >
          <label htmlFor="rating-comment" className="text-sm font-medium text-fg">
            {t.ratePrompt}
          </label>
          <Textarea
            id="rating-comment"
            value={comment}
            maxLength={2000}
            rows={3}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t.rateCommentPlaceholder}
          />
          {state === "failed" && (
            <p role="alert" className="text-sm text-danger">
              {t.sendFailed}
            </p>
          )}
          <div>
            <Button type="submit" size="lg" disabled={state === "sending"}>
              {state === "sending" && <Loader2 className="animate-spin" aria-hidden="true" />}
              {t.send}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

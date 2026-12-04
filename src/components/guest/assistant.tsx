"use client";

import { ArrowUp, BookOpen, Check, Loader2, MessageCircle, Phone, ThumbsDown, ThumbsUp, WifiOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { answerFromGuide } from "@/lib/assistant/engine";
import type { AskResponse } from "@/lib/assistant/schema";
import type { GuestGuide } from "@/lib/domain/guide";
import { guestDictionary } from "@/lib/i18n/guest-dictionary";
import { cn } from "@/lib/utils";
import { useGuest } from "./guest-context";

type Turn = {
  id: string;
  question: string;
  answer?: string;
  status?: AskResponse["status"];
  sourceIds?: string[];
  partial?: boolean;
  /** Language of the answer, when it differs from the page. */
  lang?: string;
  error?: "rate" | "down";
  reported?: boolean;
  /** Answered on the device because the network was unavailable. */
  offline?: boolean;
  rated?: boolean;
};

export function Assistant({
  guide,
  items,
  hostPhone,
  suggestions,
}: {
  /** The guide as shown to this guest — lets the assistant answer offline. */
  guide: GuestGuide;
  items: { id: string; title: string }[];
  hostPhone: string | null;
  suggestions: string[];
}) {
  const { slug, stayToken, locale, preview, getSessionId, track } = useGuest();
  const t = guestDictionary(locale);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const titles = new Map(items.map((i) => [i.id, i.title]));

  const updateTurn = (id: string, patch: Partial<Turn>) =>
    setTurns((prev) => prev.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)));

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [turns]);

  const ask = async (question: string) => {
    const text = question.trim();
    if (text.length < 2 || isLoading) return;
    const id = crypto.randomUUID();
    setTurns((prev) => [...prev, { id, question: text }]);
    setInput("");
    setIsLoading(true);
    try {
      const res = await fetch(`/api/guest/${slug}/ask`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, sessionId: getSessionId(), question: text, locale, preview, stayToken }),
      });
      if (!res.ok) {
        updateTurn(id, { error: res.status === 429 ? "rate" : "down" });
        return;
      }
      const result = (await res.json()) as AskResponse;
      updateTurn(id, {
        answer: result.answer,
        status: result.status,
        sourceIds: result.sourceIds,
        partial: result.partial,
        lang: result.locale,
      });
    } catch {
      // No network (e.g. poor coverage at the cabin): answer on the device
      // from the saved guide. Same engine, same data, just not logged.
      const local = answerFromGuide(guide, text, locale);
      updateTurn(id, { ...local, offline: true });
    } finally {
      setIsLoading(false);
    }
  };

  const rate = async (turn: Turn, helpful: boolean) => {
    updateTurn(turn.id, { rated: true });
    if (preview || turn.offline) return;
    await fetch(`/api/guest/${slug}/rate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ questionId: turn.id, sessionId: getSessionId(), helpful }),
    }).catch(() => undefined);
  };

  const reportMissing = async (turn: Turn) => {
    updateTurn(turn.id, { reported: true });
    if (preview) return;
    await fetch(`/api/guest/${slug}/feedback`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sessionId: getSessionId(),
        kind: "missing_info",
        context: turn.question.slice(0, 300),
        questionId: turn.id,
      }),
    }).catch(() => undefined);
  };

  const openSource = (id: string) => {
    setOpen(false);
    requestAnimationFrame(() => {
      const el = document.getElementById(`item-${id}`) as HTMLDetailsElement | null;
      if (!el) return;
      el.open = true;
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.querySelector("summary")?.focus({ preventScroll: true });
    });
  };

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-(--z-sticky) px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            track("open_assistant");
          }}
          className="pointer-events-auto mx-auto flex h-14 w-full max-w-(--container-guide) items-center gap-3 rounded-full border border-border bg-surface pr-2 pl-5 text-left shadow-lg transition-base transition-[box-shadow,transform] hover:shadow-md active:scale-[0.99]"
        >
          <MessageCircle className="size-5 shrink-0 text-brand" aria-hidden="true" />
          <span className="flex-1 truncate text-md text-fg-subtle">{t.askPlaceholder}</span>
          <span className="flex size-10 items-center justify-center rounded-full bg-brand text-on-brand" aria-hidden="true">
            <ArrowUp className="size-5" />
          </span>
        </button>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto flex h-[88dvh] max-w-2xl flex-col gap-0 rounded-t-xl bg-bg p-0"
        >
          <SheetHeader className="border-b border-border-subtle px-5 pt-5 pb-4 text-left">
            <SheetTitle className="font-display-tight text-2xl font-normal">{t.askTitle}</SheetTitle>
            <SheetDescription>{t.askIntro}</SheetDescription>
          </SheetHeader>

          <div ref={scroller} className="flex-1 overflow-y-auto px-5 py-5" aria-live="polite">
            {turns.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void ask(s)}
                    className="rounded-full border border-border bg-surface px-3.5 py-2 text-sm text-fg transition-fast transition-colors hover:border-brand"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <ol className="grid gap-6">
              {turns.map((turn, index) => {
                const streaming = isLoading && index === turns.length - 1 && !turn.answer && !turn.error;
                const answer = turn.answer;
                return (
                  <li key={turn.id} className="grid gap-3">
                    <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-4 py-2.5 text-md text-on-brand">
                      {turn.question}
                    </p>
                    <div className="max-w-[92%]">
                      {turn.error ? (
                        <div className="rounded-2xl rounded-bl-sm bg-surface-sunken px-4 py-3 text-md text-fg">
                          {turn.error === "rate" ? t.tooMany : t.assistantDown}
                        </div>
                      ) : answer ? (
                        <div className="rounded-2xl rounded-bl-sm border border-border-subtle bg-surface px-4 py-3">
                          <p lang={turn.lang} className="text-md whitespace-pre-line text-fg">
                            {answer}
                          </p>
                          {turn.offline && (
                            <p className="mt-2 flex items-center gap-1.5 text-xs text-fg-subtle">
                              <WifiOff className="size-3" aria-hidden="true" /> {t.offlineAnswer}
                            </p>
                          )}
                          {!streaming && turn.sourceIds && turn.sourceIds.length > 0 && (
                            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border-subtle pt-3">
                              <span className="text-xs text-fg-subtle">{turn.partial ? `${t.showAll}:` : `${t.fromGuide}:`}</span>
                              {turn.sourceIds
                                .filter((id) => titles.has(id))
                                .map((id) => (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() => openSource(id)}
                                    className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand hover:bg-brand-muted"
                                  >
                                    <BookOpen className="size-3" aria-hidden="true" /> {titles.get(id)}
                                  </button>
                                ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="flex items-center gap-2 px-1 text-sm text-fg-subtle">
                          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> {t.thinking}
                        </p>
                      )}

                      {!streaming && turn.status === "answered" && !turn.offline && (
                        <div className="mt-2 flex items-center gap-2 px-1 text-sm text-fg-subtle">
                          {turn.rated ? (
                            <span role="status">{t.helpfulThanks}</span>
                          ) : (
                            <>
                              <span>{t.helpful}</span>
                              <button
                                type="button"
                                onClick={() => rate(turn, true)}
                                className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-surface px-3 text-fg hover:border-brand"
                              >
                                <ThumbsUp className="size-3.5" aria-hidden="true" /> {t.helpfulYes}
                              </button>
                              <button
                                type="button"
                                onClick={() => rate(turn, false)}
                                className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-surface px-3 text-fg hover:border-brand"
                              >
                                <ThumbsDown className="size-3.5" aria-hidden="true" /> {t.helpfulNo}
                              </button>
                            </>
                          )}
                        </div>
                      )}

                      {!streaming && (turn.status === "unknown" || turn.error) && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {turn.status === "unknown" && (
                            <button
                              type="button"
                              disabled={turn.reported}
                              onClick={() => reportMissing(turn)}
                              className={cn(
                                "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-fast transition-colors",
                                turn.reported
                                  ? "border-success/30 bg-success-soft text-success"
                                  : "border-border bg-surface text-fg hover:border-brand",
                              )}
                            >
                              {turn.reported && <Check className="size-4" aria-hidden="true" />}
                              {turn.reported ? t.told : t.tellHost}
                            </button>
                          )}
                          {hostPhone && (
                            <a
                              href={`tel:${hostPhone.replace(/\s/g, "")}`}
                              onClick={() => track("call_host")}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-sm text-fg hover:border-brand"
                            >
                              <Phone className="size-4" aria-hidden="true" /> {t.call}
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <form
            className="border-t border-border-subtle bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            onSubmit={(e) => {
              e.preventDefault();
              void ask(input);
            }}
          >
            <div className="flex items-end gap-2 rounded-2xl border border-border-input bg-bg p-1.5 pl-4 focus-within:border-focus focus-within:ring-3 focus-within:ring-focus/20">
              <label htmlFor="assistant-input" className="sr-only">
                {t.askLabel}
              </label>
              <textarea
                id="assistant-input"
                value={input}
                rows={1}
                maxLength={500}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void ask(input);
                  }
                }}
                placeholder={t.askPlaceholder}
                className="field-sizing-content max-h-32 min-h-10 flex-1 resize-none bg-transparent py-2 text-md text-fg outline-none placeholder:text-fg-subtle"
              />
              <button
                type="submit"
                disabled={isLoading || input.trim().length < 2}
                aria-label={t.askButton}
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand transition-fast transition-opacity disabled:opacity-40"
              >
                {isLoading ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <ArrowUp className="size-5" aria-hidden="true" />}
              </button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}

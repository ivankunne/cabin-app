"use client";

import { Check, Undo2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ShareButton } from "@/components/common/share-button";
import { Button } from "@/components/ui/button";
import { markMessageSent } from "@/lib/actions/stays";
import { guestMessage, MESSAGE_KINDS, type MessageInput, type MessageKind, type MessageLanguage } from "@/lib/domain/messages";
import { cn } from "@/lib/utils";

export type MessageDue = {
  key: string;
  stayId: string;
  kind: MessageKind;
  guest: string | null;
  place: string;
  input: MessageInput;
};

const LABEL: Record<MessageKind, string> = { before: "Før ankomst", arrival: "Ankomstdagen", departure: "Før avreise" };

/** The guest messages due today, each one tap to send and tick off. */
export function MessagesToday({ messages }: { messages: MessageDue[] }) {
  const [lang, setLang] = useState<MessageLanguage>("nb");
  const [pending, startTransition] = useTransition();
  const mark = (m: MessageDue) =>
    startTransition(async () => {
      const result = await markMessageSent(m.stayId, m.kind);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast("Markert som sendt", {
        action: { label: <Undo2 className="size-3" aria-label="Angre" />, onClick: () => void markMessageSent(m.stayId, m.kind, false) },
      });
    });

  return (
    <div className="grid gap-2">
      <div role="group" aria-label="Språk i meldingene" className="flex gap-1.5">
        {(["nb", "en"] as const).map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={lang === l}
            onClick={() => setLang(l)}
            className={cn(
              "h-7 rounded-full border px-2.5 text-xs transition-fast transition-colors",
              lang === l ? "border-brand bg-brand text-on-brand" : "border-border bg-surface text-fg hover:border-brand",
            )}
          >
            {l === "nb" ? "Norsk" : "English"}
          </button>
        ))}
      </div>
      <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
        {messages.map((m) => (
          <li key={m.key} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-fg">
                {LABEL[m.kind]}: {m.guest ?? "gjest uten navn"}
              </p>
              <p className="truncate text-xs text-fg-subtle">
                {m.place} · {MESSAGE_KINDS.find((k) => k.kind === m.kind)?.when}
              </p>
            </div>
            <ShareButton
              size="sm"
              variant="default"
              label="Send"
              title={m.place}
              text={guestMessage(m.kind, lang, m.input)}
              onShared={() => mark(m)}
              aria-label={`Send ${LABEL[m.kind].toLowerCase()} til ${m.guest ?? "gjesten"}`}
            />
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={pending}
              onClick={() => mark(m)}
              aria-label={`Merk som sendt: ${LABEL[m.kind].toLowerCase()} til ${m.guest ?? "gjesten"}`}
            >
              <Check aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

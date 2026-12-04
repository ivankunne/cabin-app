"use client";

import { useState } from "react";
import { CopyButton } from "@/components/common/copy-button";
import { ShareButton } from "@/components/common/share-button";
import { guestMessage, MESSAGE_KINDS, type MessageInput, type MessageKind, type MessageLanguage } from "@/lib/domain/messages";
import { cn } from "@/lib/utils";

/** Pick a moment and a language, read the message, copy it. */
export function MessageTemplates({ input, className }: { input: MessageInput; className?: string }) {
  const [kind, setKind] = useState<MessageKind>("before");
  const [lang, setLang] = useState<MessageLanguage>("nb");
  const message = guestMessage(kind, lang, input);
  const current = MESSAGE_KINDS.find((k) => k.kind === kind)!;

  return (
    <div className={cn("grid gap-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Når meldingen sendes" className="flex flex-wrap gap-1.5">
          {MESSAGE_KINDS.map((k) => (
            <Chip key={k.kind} selected={kind === k.kind} onClick={() => setKind(k.kind)}>
              {k.label}
            </Chip>
          ))}
        </div>
        <div role="group" aria-label="Språk" className="flex gap-1.5">
          <Chip selected={lang === "nb"} onClick={() => setLang("nb")}>
            Norsk
          </Chip>
          <Chip selected={lang === "en"} onClick={() => setLang("en")}>
            English
          </Chip>
        </div>
      </div>
      <p className="text-sm text-fg-subtle">{current.when}</p>
      <blockquote lang={lang} className="rounded-md border border-border bg-surface p-4 text-sm whitespace-pre-line text-fg">
        {message}
      </blockquote>
      <div className="flex flex-wrap gap-2">
        <ShareButton text={message} title={input.propertyName} label="Send melding" variant="default" />
        <CopyButton value={message} label="Kopier" />
      </div>
    </div>
  );
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center rounded-full border px-3 text-sm transition-fast transition-colors",
        selected ? "border-brand bg-brand text-on-brand" : "border-border bg-surface text-fg hover:border-brand",
      )}
    >
      {children}
    </button>
  );
}

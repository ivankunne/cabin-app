import { Wifi, KeyRound, Flame } from "lucide-react";
import { cn } from "@/lib/utils";

/** Static depiction of a guest guide — decorative, hidden from assistive tech. */
export function GuidePreviewIllustration({ className }: { className?: string }) {
  return (
    <div className={cn("relative max-w-sm", className)}>
      <div className="rounded-xl border border-border bg-bg p-6 shadow-lg">
        <p className="eyebrow">Velkommen til</p>
        <p className="font-display-tight mt-1 text-2xl text-fg">Fjellro</p>
        <p className="mt-1 text-sm text-fg-muted">Hemsedal · 6 gjester</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <div className="rounded-md border border-border-subtle bg-surface p-3">
            <Wifi className="size-4 text-brand" />
            <p className="mt-2 text-xs text-fg-subtle">Wi-Fi</p>
            <p className="font-mono text-sm text-fg">fjellro-gjest</p>
          </div>
          <div className="rounded-md border border-border-subtle bg-surface p-3">
            <KeyRound className="size-4 text-brand" />
            <p className="mt-2 text-xs text-fg-subtle">Innsjekk</p>
            <p className="text-sm text-fg">fra 15:00</p>
          </div>
        </div>
        <div className="mt-4 border-t border-border-subtle pt-4">
          <p className="flex items-center gap-2 text-sm font-medium text-fg">
            <Flame className="size-4 text-accent" /> Slik fyrer du i peisen
          </p>
          <p className="mt-1 text-sm text-fg-muted">
            Åpne spjeldet helt før du tenner. Bjørkeved ligger i boden…
          </p>
        </div>
      </div>
      <div className="absolute -right-8 -bottom-6 w-56 rounded-lg border border-border bg-surface p-3 shadow-md">
        <p className="text-xs text-fg-subtle">Gjest spør</p>
        <p className="text-sm text-fg">Hvor lenge tar badstuen å varme opp?</p>
        <p className="mt-2 text-xs text-fg-subtle">Svar fra guiden</p>
        <p className="text-sm text-fg">Rundt 45 minutter. Bryteren sitter bak døren.</p>
      </div>
    </div>
  );
}

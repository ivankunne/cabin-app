"use client";

import { Loader2, Sparkles } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { FormAlert } from "@/components/form/form-alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { importGuideText } from "@/lib/actions/import";
import type { ImportedFacts } from "@/lib/import/parse-text";
import { FactsReview } from "./facts-review";

export function ImportPanel({
  propertyId,
  currentFacts,
}: {
  propertyId: string;
  currentFacts: Partial<Record<keyof ImportedFacts, string | number | null>>;
}) {
  const uid = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState<{ count: number; facts: ImportedFacts } | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () =>
    startTransition(async () => {
      setError(null);
      setFinished(null);
      const result = await importGuideText(propertyId, text);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setFinished(result.data);
      setText("");
      requestAnimationFrame(() => document.getElementById("review")?.scrollIntoView({ behavior: "smooth" }));
    });

  return (
    <div className="grid gap-6">
      {finished && (
        <FormAlert tone={finished.count > 0 ? "success" : "info"}>
          {finished.count > 0
            ? `Teksten ble delt opp i ${finished.count} forslag. Se over dem nedenfor – ingenting vises for gjester før du godkjenner.`
            : "Fant ingen avsnitt å lage forslag av. Prøv å skille temaene med tomme linjer eller overskrifter."}
        </FormAlert>
      )}
      {finished && <FactsReview propertyId={propertyId} facts={finished.facts} current={currentFacts} />}

      <form
        className="rounded-lg border border-border bg-surface shadow-xs"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) submit();
        }}
      >
        <label htmlFor={`${uid}-text`} className="sr-only">
          Tekst om stedet
        </label>
        <Textarea
          id={`${uid}-text`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={12}
          maxLength={60000}
          disabled={pending}
          className="min-h-64 resize-y rounded-b-none border-0 bg-transparent px-5 pt-5 text-base shadow-none focus-visible:ring-0"
          placeholder={
            "Lim inn velkomstbrevet, husmanualen eller notatene dine.\n\nSkill temaene med en tom linje eller en overskrift, f.eks.:\n\nBadstue\nBryteren sitter bak døra. Den tar ca. 45 minutter å varme opp.\n\nParkering\nTo plasser ved bommen."
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-4 py-3">
          <p className="text-xs text-fg-subtle">
            Hvert avsnitt blir et forslag. Wi-Fi, tider og kontaktinfo plukkes ut automatisk.
          </p>
          <Button type="submit" disabled={pending || !text.trim()}>
            {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
            Lag forslag
          </Button>
        </div>
      </form>

      {error && <FormAlert>{error}</FormAlert>}
    </div>
  );
}

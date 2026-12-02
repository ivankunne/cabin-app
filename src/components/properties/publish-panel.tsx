"use client";

import { ExternalLink, Globe, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CopyButton } from "@/components/common/copy-button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { setPropertyPublished } from "@/lib/actions/properties";

export function PublishPanel({
  propertyId,
  published,
  guideUrl,
  essentialsDone,
}: {
  propertyId: string;
  published: boolean;
  guideUrl: string;
  essentialsDone: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);

  const setPublished = (next: boolean) =>
    startTransition(async () => {
      const result = await setPropertyPublished(propertyId, next);
      if (!result.ok) toast.error(result.message);
      else toast.success(next ? "Guiden er publisert" : "Guiden er skjult for gjester");
    });

  return (
    <section aria-labelledby="publish-heading" className="rounded-lg border border-border bg-surface p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="publish-heading" className="flex items-center gap-2 font-medium text-fg">
            <Globe className="size-4 text-brand" aria-hidden="true" />
            {published ? "Guiden er åpen for gjester" : "Guiden er ikke publisert ennå"}
          </h2>
          <p className="mt-1 text-sm text-fg-muted">
            {published
              ? "Alle med lenken eller QR-koden kan åpne guiden. Endringer vises med en gang."
              : essentialsDone
                ? "Det viktigste er på plass. Publiser når du er klar – du kan fortsette å forbedre etterpå."
                : "Du kan publisere når som helst, men gjestene får mest ut av guiden når det viktigste er fylt inn."}
          </p>
        </div>
        {published ? (
          <Button variant="outline" disabled={pending} onClick={() => setConfirmUnpublish(true)}>
            Skjul guiden
          </Button>
        ) : (
          <Button disabled={pending} onClick={() => setPublished(true)}>
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Publiser guiden
          </Button>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 rounded-md bg-surface-sunken p-2 pl-3">
        <code className="min-w-0 flex-1 truncate font-mono text-sm text-fg" title={guideUrl}>
          {guideUrl.replace(/^https?:\/\//, "")}
        </code>
        <CopyButton value={guideUrl} size="sm" label="Kopier lenke" />
        {published && (
          <Button variant="ghost" size="sm" asChild>
            <a href={guideUrl} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden="true" /> Åpne
              <span className="sr-only">(åpnes i ny fane)</span>
            </a>
          </Button>
        )}
      </div>

      <AlertDialog open={confirmUnpublish} onOpenChange={setConfirmUnpublish}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Skjule guiden for gjester?</AlertDialogTitle>
            <AlertDialogDescription>
              Gjester som har lenken eller QR-koden, får ikke åpnet guiden før du publiserer den igjen.
              Innholdet ditt beholdes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction onClick={() => setPublished(false)}>Skjul guiden</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

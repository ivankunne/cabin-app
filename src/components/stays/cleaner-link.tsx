"use client";

import { ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { CopyButton } from "@/components/common/copy-button";
import { Button } from "@/components/ui/button";
import { setCleanerLink } from "@/lib/actions/stays";

export function CleanerLink({ propertyId, url }: { propertyId: string; url: string | null }) {
  const [pending, startTransition] = useTransition();
  const run = (mode: "enable" | "disable" | "regenerate", done: string) =>
    startTransition(async () => {
      const result = await setCleanerLink(propertyId, mode);
      if (!result.ok) toast.error(result.message);
      else toast.success(done);
    });

  if (!url) {
    return (
      <div className="rounded-lg border border-dashed border-border-strong p-5">
        <p className="text-fg">
          Gi renholderen eller vaktmesteren en egen lenke: neste utsjekk og innsjekk, dine notater for renhold, og en knapp for
          «ferdig», «noe er ødelagt» eller «må fylles på» – med bilde.
        </p>
        <p className="mt-1 text-sm text-fg-subtle">Lenken viser bare datoer – aldri gjestenes navn eller dørkoder.</p>
        <Button className="mt-4" disabled={pending} onClick={() => run("enable", "Lenken for renhold er klar.")}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          Lag lenke for renhold
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface p-2 pl-3">
        <code className="min-w-0 flex-1 truncate font-mono text-sm">{url}</code>
        <CopyButton value={url} size="sm" label="Kopier" />
        <Button variant="ghost" size="sm" asChild>
          <a href={url} target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden="true" /> Åpne<span className="sr-only"> (ny fane)</span>
          </a>
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => run("regenerate", "Ny lenke laget. Den gamle virker ikke lenger.")}
        >
          <RefreshCw aria-hidden="true" /> Lag ny lenke
        </Button>
        <Button variant="danger-ghost" size="sm" disabled={pending} onClick={() => run("disable", "Lenken for renhold er slått av.")}>
          Slå av lenken
        </Button>
      </div>
    </div>
  );
}

"use client";

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="mx-auto grid max-w-(--container-form) gap-4 py-16">
      <h1 className="font-display-tight text-2xl text-fg">Noe gikk galt</h1>
      <p className="text-fg-muted">
        Vi fikk ikke lastet denne siden. Ingenting du har lagret er tapt. Prøv igjen, og ta kontakt hvis det fortsetter.
      </p>
      {error.digest && <p className="font-mono text-xs text-fg-subtle">Referanse: {error.digest}</p>}
      <div>
        <Button onClick={reset}>
          <RotateCcw aria-hidden="true" /> Prøv igjen
        </Button>
      </div>
    </div>
  );
}

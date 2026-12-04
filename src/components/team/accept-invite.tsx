"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { FormAlert } from "@/components/form/form-alert";
import { Button } from "@/components/ui/button";
import { acceptInvite } from "@/lib/actions/team";

export function AcceptInvite({ token }: { token: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="grid gap-3">
      {error && <FormAlert>{error}</FormAlert>}
      <div>
        <Button
          size="lg"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await acceptInvite(token);
              if (result && !result.ok) setError(result.message);
            })
          }
        >
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          Bli med
        </Button>
      </div>
    </div>
  );
}

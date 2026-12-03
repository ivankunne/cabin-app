"use client";

import { MessageSquareHeart } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, useActionState, useState } from "react";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { sendHostFeedback } from "@/lib/actions/host-feedback";

/** Sidebar entry point for beta feedback straight to the team. */
export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" className="w-full justify-start gap-2.5 px-2.5 text-fg-muted" onClick={() => setOpen(true)}>
        <MessageSquareHeart aria-hidden="true" /> Gi tilbakemelding
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          {open && (
            <Suspense fallback={null}>
              <FeedbackForm onDone={() => setOpen(false)} />
            </Suspense>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function FeedbackForm({ onDone }: { onDone: () => void }) {
  const pathname = usePathname();
  const [state, action] = useActionState(sendHostFeedback, null);

  if (state?.ok) {
    return (
      <div className="grid gap-4">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-normal">Tusen takk!</DialogTitle>
          <DialogDescription>Vi leser alt og svarer på e-post hvis vi har spørsmål.</DialogDescription>
        </DialogHeader>
        <div>
          <Button onClick={onDone}>Lukk</Button>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-4">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl font-normal">Gi tilbakemelding</DialogTitle>
        <DialogDescription>
          Noe som ikke virker, mangler eller kunne vært enklere? Vi er i beta, og alt du skriver hjelper.
        </DialogDescription>
      </DialogHeader>
      {state && !state.ok && <FormAlert>{state.message}</FormAlert>}
      <input type="hidden" name="page" value={pathname} />
      <Textarea name="message" rows={6} maxLength={4000} required aria-label="Tilbakemelding" autoFocus />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          Avbryt
        </Button>
        <SubmitButton pendingLabel="Sender…">Send</SubmitButton>
      </div>
    </form>
  );
}

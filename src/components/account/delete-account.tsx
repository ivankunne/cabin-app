"use client";

import { useActionState, useState } from "react";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteAccount } from "@/lib/actions/account";

export function DeleteAccount({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [state, action] = useActionState(deleteAccount, null);
  const matches = Boolean(email) && confirm.trim().toLowerCase() === email!.toLowerCase();

  return (
    <section className="rounded-lg border border-danger/30 p-5">
      <h2 className="font-medium text-fg">Slett konto</h2>
      <p className="mt-1 text-sm text-fg-muted">
        Sletter kontoen din og alle steder, guider, bilder, oversettelser og innsikt for godt. Gjestelenker og QR-koder
        slutter å virke.
      </p>
      <Button variant="danger-ghost" className="mt-4 border-danger/30" onClick={() => setOpen(true)}>
        Slett kontoen min
      </Button>

      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setConfirm("");
        }}
      >
        <AlertDialogContent>
          <form action={action} className="grid gap-4">
            <AlertDialogHeader>
              <AlertDialogTitle>Slette kontoen for godt?</AlertDialogTitle>
              <AlertDialogDescription>
                Dette kan ikke angres. Skriv inn e-postadressen din ({email}) for å bekrefte.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {state && !state.ok && <FormAlert>{state.message}</FormAlert>}
            <div className="grid gap-1.5">
              <Label htmlFor="confirm-delete-account">E-postadresse</Label>
              <Input
                id="confirm-delete-account"
                name="confirm"
                type="email"
                autoComplete="off"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel type="button">Avbryt</AlertDialogCancel>
              <SubmitButton variant="destructive" disabled={!matches} pendingLabel="Sletter…">
                Slett for godt
              </SubmitButton>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

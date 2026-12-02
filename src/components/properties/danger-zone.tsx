"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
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
import { deleteProperty } from "@/lib/actions/properties";

export function DangerZone({ propertyId, propertyName }: { propertyId: string; propertyName: string }) {
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [pending, startTransition] = useTransition();
  const matches = confirmation.trim() === propertyName.trim();

  return (
    <section className="rounded-lg border border-danger/30 p-5">
      <h2 className="font-medium text-fg">Slett stedet</h2>
      <p className="mt-1 text-sm text-fg-muted">
        Sletter guiden, all kunnskap, bilder og innsikt for {propertyName}. Lenken og QR-koden slutter å virke.
      </p>
      <Button variant="danger-ghost" className="mt-4 border-danger/30" onClick={() => setOpen(true)}>
        Slett {propertyName}
      </Button>

      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setConfirmation("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Slette {propertyName} for godt?</AlertDialogTitle>
            <AlertDialogDescription>
              Dette kan ikke angres. Skriv inn navnet på stedet for å bekrefte.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor="confirm-delete">Navn på stedet</Label>
            <Input
              id="confirm-delete"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              autoComplete="off"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={!matches || pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await deleteProperty(propertyId);
                  if (result && !result.ok) toast.error(result.message);
                })
              }
            >
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Slett for godt
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

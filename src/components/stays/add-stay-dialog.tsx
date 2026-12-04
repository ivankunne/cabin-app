"use client";

import { Loader2, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { describedBy, Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { createStay } from "@/lib/actions/stays";

export function AddStayDialog({ propertyId, today }: { propertyId: string; today: string }) {
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [checkIn, setCheckIn] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus aria-hidden="true" /> Ny booking
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setErrors({});
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ny booking</DialogTitle>
            <DialogDescription>
              Gjesten får sin egen lenke med navn og datoer – og det du har merket «kun for gjester med booking».
            </DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              startTransition(async () => {
                const result = await createStay(propertyId, {
                  guestName: form.get("guestName"),
                  checkIn: form.get("checkIn"),
                  checkOut: form.get("checkOut"),
                });
                if (!result.ok) {
                  setErrors(result.fieldErrors ?? { _form: result.message });
                  return;
                }
                setOpen(false);
                setErrors({});
                setCheckIn("");
                toast.success("Bookingen er lagt til. Kopier lenken og send den til gjesten.");
              });
            }}
          >
            <Field id="stay-guest" label="Gjestens navn" optional hint="Vises som «Velkommen, …» i guiden." error={errors.guestName}>
              <Input
                id="stay-guest"
                name="guestName"
                maxLength={120}
                placeholder="f.eks. familien Hansen"
                aria-invalid={Boolean(errors.guestName)}
                aria-describedby={describedBy("stay-guest", { hint: true, error: errors.guestName })}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="stay-in" label="Ankomst" error={errors.checkIn}>
                <Input
                  id="stay-in"
                  name="checkIn"
                  type="date"
                  required
                  min={today}
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  aria-invalid={Boolean(errors.checkIn)}
                  aria-describedby={describedBy("stay-in", { error: errors.checkIn })}
                />
              </Field>
              <Field id="stay-out" label="Avreise" error={errors.checkOut}>
                <Input
                  id="stay-out"
                  name="checkOut"
                  type="date"
                  required
                  min={checkIn || today}
                  aria-invalid={Boolean(errors.checkOut)}
                  aria-describedby={describedBy("stay-out", { error: errors.checkOut })}
                />
              </Field>
            </div>
            {errors._form && (
              <p role="alert" className="text-sm font-medium text-danger">
                {errors._form}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Avbryt
              </Button>
              <Button type="submit" disabled={pending}>
                {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
                Lag lenke
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

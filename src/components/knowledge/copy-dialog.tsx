"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { copyKnowledgeItems } from "@/lib/actions/knowledge";

export type CopyRequest = { itemIds: string[]; label: string };

/** Copy one entry or a whole section to another place in the organisation. */
export function CopyDialog({
  request,
  onClose,
  properties,
}: {
  request: CopyRequest | null;
  onClose: () => void;
  properties: { id: string; name: string }[];
}) {
  const [target, setTarget] = useState(properties.length === 1 ? properties[0].id : "");
  const [pending, startTransition] = useTransition();

  return (
    <Dialog open={request !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Kopier til et annet sted</DialogTitle>
          <DialogDescription>
            {request?.label} kopieres med bilder og oversettelser. Du kan endre kopien etterpå uten at originalen påvirkes.
          </DialogDescription>
        </DialogHeader>
        <Field id="copy-target" label="Kopier til">
          <Select value={target} onValueChange={setTarget}>
            <SelectTrigger id="copy-target" className="w-full">
              <SelectValue placeholder="Velg sted" />
            </SelectTrigger>
            <SelectContent>
              {properties.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Avbryt
          </Button>
          <Button
            disabled={!target || pending || !request}
            onClick={() =>
              request &&
              startTransition(async () => {
                const result = await copyKnowledgeItems({ itemIds: request.itemIds, targetPropertyId: target });
                if (!result.ok) {
                  toast.error(result.message);
                  return;
                }
                const name = properties.find((p) => p.id === target)?.name ?? "stedet";
                toast.success(`${result.data.copied} ${result.data.copied === 1 ? "punkt" : "punkter"} kopiert til ${name}`);
                onClose();
              })
            }
          >
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Kopier
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

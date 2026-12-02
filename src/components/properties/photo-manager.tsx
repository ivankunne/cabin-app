"use client";

import { ImagePlus, Loader2, MoreHorizontal, Star, Trash2, Type } from "lucide-react";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { deletePhoto, movePhotoToFront, registerPhoto, updatePhotoAlt } from "@/lib/actions/properties";
import { resizeImage } from "@/lib/client/files";
import { PHOTO_BUCKET, photoUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";

const MAX_PHOTOS = 12;

type Photo = { id: string; storage_path: string; alt: string | null; width: number | null; height: number | null };

export function PhotoManager({
  organizationId,
  propertyId,
  photos,
}: {
  organizationId: string;
  propertyId: string;
  photos: Photo[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null);
  const [altFor, setAltFor] = useState<Photo | null>(null);
  const [altText, setAltText] = useState("");
  const [deleting, setDeleting] = useState<Photo | null>(null);
  const [pending, startTransition] = useTransition();

  const upload = async (files: FileList) => {
    const room = MAX_PHOTOS - photos.length;
    const list = Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, room);
    if (files.length > room) toast.info(`Du kan ha opptil ${MAX_PHOTOS} bilder. Noen ble ikke lagt til.`);
    if (list.length === 0) return;

    const supabase = createClient();
    setUploading({ done: 0, total: list.length });
    let failed = 0;
    for (const file of list) {
      try {
        const { blob, width, height } = await resizeImage(file, 2400, 0.85);
        const path = `${organizationId}/${propertyId}/${crypto.randomUUID()}.jpg`;
        const { error } = await supabase.storage
          .from(PHOTO_BUCKET)
          .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
        if (error) throw error;
        const result = await registerPhoto({ propertyId, storagePath: path, width, height });
        if (!result.ok) throw new Error(result.message);
      } catch (error) {
        console.error(error);
        failed += 1;
      }
      setUploading((prev) => (prev ? { ...prev, done: prev.done + 1 } : prev));
    }
    setUploading(null);
    if (failed) toast.error(`${failed} av ${list.length} bilder kunne ikke lastes opp. Prøv igjen.`);
    else toast.success(list.length === 1 ? "Bildet er lastet opp" : `${list.length} bilder er lastet opp`);
  };

  const act = (fn: () => Promise<{ ok: boolean; message?: string }>, success: string) =>
    startTransition(async () => {
      const result = await fn();
      if (result.ok) toast.success(success);
      else toast.error(result.message ?? "Noe gikk galt.");
    });

  return (
    <div className="grid gap-4">
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo, index) => (
            <li key={photo.id} className="group relative aspect-[4/3] overflow-hidden rounded-md bg-surface-sunken">
              <Image
                src={photoUrl(photo.storage_path)}
                alt={photo.alt ?? ""}
                fill
                sizes="(min-width: 40rem) 14rem, 50vw"
                className="object-cover"
              />
              {index === 0 && (
                <span className="absolute top-2 left-2 rounded-full bg-fg/80 px-2 py-0.5 text-xs font-medium text-fg-inverse">
                  Forsidebilde
                </span>
              )}
              <div className="absolute top-1.5 right-1.5">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="secondary" size="icon-sm" aria-label={`Valg for bilde ${index + 1}`} disabled={pending}>
                      <MoreHorizontal aria-hidden="true" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {index > 0 && (
                      <DropdownMenuItem onSelect={() => act(() => movePhotoToFront(photo.id), "Forsidebildet er endret")}>
                        <Star aria-hidden="true" /> Bruk som forsidebilde
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onSelect={() => {
                        setAltText(photo.alt ?? "");
                        setAltFor(photo);
                      }}
                    >
                      <Type aria-hidden="true" /> {photo.alt ? "Endre bildetekst" : "Legg til bildetekst"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(photo)}>
                      <Trash2 aria-hidden="true" /> Slett
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          if (e.target.files) void upload(e.target.files);
          e.target.value = "";
        }}
      />
      {photos.length < MAX_PHOTOS && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={uploading !== null}
          className="flex items-center justify-center gap-2 rounded-md border border-dashed border-border-strong px-4 py-6 text-sm text-fg-muted transition-fast transition-colors hover:border-brand hover:text-fg disabled:cursor-wait"
        >
          {uploading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span aria-live="polite">
                Laster opp {uploading.done + 1} av {uploading.total}…
              </span>
            </>
          ) : (
            <>
              <ImagePlus className="size-4" aria-hidden="true" />
              {photos.length === 0 ? "Last opp bilder av stedet" : "Legg til flere bilder"}
            </>
          )}
        </button>
      )}
      <p className="text-xs text-fg-subtle">
        Bildene skaleres ned automatisk, og posisjonsdata fra mobilen fjernes. Maks {MAX_PHOTOS} bilder.
      </p>

      <Dialog open={altFor !== null} onOpenChange={(open) => !open && setAltFor(null)}>
        <DialogContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const photo = altFor;
              setAltFor(null);
              if (photo) act(() => updatePhotoAlt(photo.id, altText), "Bildeteksten er lagret");
            }}
          >
            <DialogHeader>
              <DialogTitle>Bildetekst</DialogTitle>
              <DialogDescription>
                Beskriv kort hva bildet viser. Det hjelper gjester som bruker skjermleser.
              </DialogDescription>
            </DialogHeader>
            <Input
              className="mt-4"
              aria-label="Bildetekst"
              value={altText}
              maxLength={300}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="f.eks. Stua med peis og utsikt mot fjellet"
              autoFocus
            />
            <DialogFooter className="mt-4">
              <Button type="button" variant="ghost" onClick={() => setAltFor(null)}>
                Avbryt
              </Button>
              <Button type="submit">Lagre</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Slette bildet?</AlertDialogTitle>
            <AlertDialogDescription>Bildet fjernes fra guiden. Dette kan ikke angres.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const photo = deleting;
                setDeleting(null);
                if (photo) act(() => deletePhoto(photo.id), "Bildet er slettet");
              }}
            >
              Slett
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

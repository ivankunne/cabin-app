"use client";

import { useObject } from "@ai-sdk/react";
import { FileText, ImageIcon, Loader2, Paperclip, Sparkles, Square, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { FormAlert } from "@/components/form/form-alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { type ExtractedFacts, extractionSchema } from "@/lib/ai/extraction-schema";
import { type PreparedFile, prepareForExtraction } from "@/lib/client/files";
import { CATEGORY_META } from "@/lib/domain/categories";
import { cn } from "@/lib/utils";
import { FactsReview } from "./facts-review";

const MAX_FILES = 4;

function readableError(error: Error): string {
  try {
    const parsed = JSON.parse(error.message) as { message?: string };
    if (parsed.message) return parsed.message;
  } catch {
    // not JSON
  }
  return "Assistenten fikk ikke lest materialet akkurat nå. Prøv igjen, eller legg inn informasjonen manuelt.";
}

export function ImportPanel({
  propertyId,
  currentFacts,
}: {
  propertyId: string;
  currentFacts: Partial<Record<keyof ExtractedFacts, string | number | null>>;
}) {
  const router = useRouter();
  const uid = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<PreparedFile[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [finished, setFinished] = useState<{ count: number; facts: ExtractedFacts | null } | null>(null);

  const { object, submit, isLoading, error, stop } = useObject({
    api: "/api/host/extract",
    schema: extractionSchema,
    onFinish: ({ object: result }) => {
      setFinished({ count: result?.items.length ?? 0, facts: result?.facts ?? null });
      setText("");
      setFiles([]);
      router.refresh();
      requestAnimationFrame(() => document.getElementById("review")?.scrollIntoView({ behavior: "smooth" }));
    },
  });

  const addFiles = async (list: FileList | File[]) => {
    setFileError(null);
    const incoming = Array.from(list).slice(0, MAX_FILES - files.length);
    if (list.length > incoming.length) setFileError(`Du kan legge ved opptil ${MAX_FILES} filer om gangen.`);
    setPreparing(true);
    try {
      const prepared: PreparedFile[] = [];
      for (const file of incoming) prepared.push(await prepareForExtraction(file));
      setFiles((prev) => [...prev, ...prepared]);
    } catch (e) {
      setFileError(e instanceof Error ? e.message : "Kunne ikke lese filen.");
    } finally {
      setPreparing(false);
    }
  };

  const canSubmit = (text.trim().length > 0 || files.length > 0) && !isLoading && !preparing;
  const streamedItems = (object?.items ?? []).filter((i) => i?.title);

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border bg-surface p-6 shadow-xs" aria-live="polite">
        <div className="flex items-center justify-between gap-4">
          <p className="flex items-center gap-2 font-medium text-fg">
            <Loader2 className="size-4 animate-spin text-brand" aria-hidden="true" />
            {streamedItems.length === 0
              ? "Leser materialet ditt…"
              : `Har funnet ${streamedItems.length} ${streamedItems.length === 1 ? "punkt" : "punkter"} så langt…`}
          </p>
          <Button variant="ghost" size="sm" onClick={stop}>
            <Square aria-hidden="true" /> Stopp
          </Button>
        </div>
        {streamedItems.length > 0 && (
          <ul className="mt-5 grid gap-2">
            {streamedItems.map((item, index) => (
              <li
                key={index}
                className="flex items-baseline gap-3 rounded-md bg-surface-sunken px-3 py-2 text-sm animate-in fade-in-0 slide-in-from-bottom-1 duration-(--duration-slow)"
              >
                <span className="eyebrow w-24 shrink-0">
                  {item?.category ? CATEGORY_META[item.category].label : ""}
                </span>
                <span className="truncate text-fg">{item?.title}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      {finished && (
        <FormAlert tone="success">
          {finished.count > 0
            ? `Assistenten laget ${finished.count} forslag. Se over dem nedenfor – ingenting vises for gjester før du godkjenner.`
            : "Assistenten fant ikke noe å lage forslag av. Prøv med mer detaljert tekst."}
        </FormAlert>
      )}
      {finished?.facts && (
        <FactsReview propertyId={propertyId} facts={finished.facts} current={currentFacts} />
      )}

      <form
        className={cn(
          "rounded-lg border bg-surface shadow-xs transition-fast transition-colors",
          dragging ? "border-brand ring-3 ring-brand/15" : "border-border",
        )}
        onSubmit={(e) => {
          e.preventDefault();
          if (!canSubmit) return;
          setFinished(null);
          submit({ propertyId, text, files: files.map(({ name, mediaType, data }) => ({ name, mediaType, data })) });
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length) void addFiles(e.dataTransfer.files);
        }}
      >
        <label htmlFor={`${uid}-text`} className="sr-only">
          Tekst om stedet
        </label>
        <Textarea
          id={`${uid}-text`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          maxLength={60000}
          className="min-h-56 resize-y rounded-b-none border-0 bg-transparent px-5 pt-5 text-base shadow-none focus-visible:ring-0"
          placeholder={
            "Lim inn velkomstbrevet, husmanualen eller notatene dine – eller skriv fritt.\n\nF.eks.: «Nøkkelen ligger i nøkkelboksen ved døra, koden får dere på SMS. Badstuen tar ca. 45 minutter å varme opp, bryteren sitter bak døra. Søppel kastes i containeren ved bommen…»"
          }
        />
        {files.length > 0 && (
          <ul className="flex flex-wrap gap-2 px-5 pb-3" aria-label="Vedlagte filer">
            {files.map((file, index) => (
              <li key={`${file.name}-${index}`} className="flex items-center gap-1.5 rounded-full bg-surface-sunken py-1 pr-1 pl-3 text-sm">
                {file.mediaType === "application/pdf" ? (
                  <FileText className="size-3.5 text-fg-subtle" aria-hidden="true" />
                ) : (
                  <ImageIcon className="size-3.5 text-fg-subtle" aria-hidden="true" />
                )}
                <span className="max-w-48 truncate">{file.name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="rounded-full"
                  aria-label={`Fjern ${file.name}`}
                  onClick={() => setFiles((prev) => prev.filter((_, i) => i !== index))}
                >
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-4 py-3">
          <div className="flex items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,image/*"
              multiple
              className="sr-only"
              id={`${uid}-files`}
              onChange={(e) => {
                if (e.target.files) void addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="ghost"
              disabled={files.length >= MAX_FILES || preparing}
              onClick={() => fileInput.current?.click()}
            >
              {preparing ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Paperclip aria-hidden="true" />}
              Legg ved PDF eller bilde
            </Button>
            <span className="hidden text-xs text-fg-subtle sm:inline">eller dra filer hit</span>
          </div>
          <Button type="submit" disabled={!canSubmit}>
            <Sparkles aria-hidden="true" /> Lag forslag
          </Button>
        </div>
      </form>

      {(fileError || error) && <FormAlert>{fileError ?? readableError(error!)}</FormAlert>}

      <p className="text-sm text-fg-subtle">
        Tips: Ta bilde av bruksanvisningen til badstuen eller varmepumpen – assistenten skriver av det som er relevant.
        Innholdet behandles kun for å lage forslag til guiden din.
      </p>
    </div>
  );
}

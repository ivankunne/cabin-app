"use client";

import { Camera, CircleAlert, Loader2, MessageSquare, PackageOpen, Sparkles, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { resizeImage } from "@/lib/client/files";
import type { ReportKind } from "@/lib/domain/cleaner";
import { cn } from "@/lib/utils";

const KINDS: { kind: ReportKind; label: string; icon: typeof Sparkles; placeholder: string }[] = [
  { kind: "done", label: "Ferdig", icon: Sparkles, placeholder: "Noe verten bør vite? (valgfritt)" },
  { kind: "issue", label: "Noe er ødelagt", icon: CircleAlert, placeholder: "Hva er ødelagt eller virker ikke?" },
  { kind: "restock", label: "Må fylles på", icon: PackageOpen, placeholder: "Hva er tomt? f.eks. toalettpapir, oppvasktabletter" },
  { kind: "note", label: "Annet", icon: MessageSquare, placeholder: "Skriv en beskjed til verten" },
];
const NAME_KEY = "cleaner_name";

export function CleanerReportForm({ token }: { token: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  // The name field appears once a kind is chosen; prefill it from last time.
  const choose = (k: ReportKind) => {
    setKind(k);
    if (!name) {
      try {
        setName(localStorage.getItem(NAME_KEY) ?? "");
      } catch {}
    }
  };

  const selected = KINDS.find((k) => k.kind === kind);
  const canSend = kind === "done" || Boolean(message.trim() || photo);

  const submit = async () => {
    if (!kind || !canSend) return;
    setState("sending");
    try {
      localStorage.setItem(NAME_KEY, name.trim());
    } catch {}
    let photoPath: string | undefined;
    if (photo) {
      const form = new FormData();
      form.append("photo", photo.blob, "photo.jpg");
      const res = await fetch(`/api/cleaner/${token}/photo`, { method: "POST", body: form }).catch(() => null);
      if (res?.ok) photoPath = ((await res.json()) as { path: string }).path;
    }
    const res = await fetch(`/api/cleaner/${token}/report`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, message, reporterName: name, photoPath }),
    }).catch(() => null);
    setState(res?.ok ? "sent" : "failed");
  };

  if (state === "sent") {
    return (
      <div role="status" className="rounded-xl bg-success-soft p-5 text-success">
        <p className="font-medium">Takk! Verten har fått beskjed.</p>
        <Button
          variant="link"
          className="mt-2"
          onClick={() => {
            setKind(null);
            setMessage("");
            setPhoto(null);
            setState("idle");
          }}
        >
          Send en melding til
        </Button>
      </div>
    );
  }

  return (
    <form
      className="grid gap-4 rounded-xl border border-border bg-surface p-5"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div role="group" aria-label="Hva gjelder det?" className="grid grid-cols-2 gap-2">
        {KINDS.map(({ kind: k, label, icon: Icon }) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            onClick={() => choose(k)}
            className={cn(
              "flex min-h-14 items-center gap-2 rounded-lg border px-3 text-left font-medium transition-fast transition-colors",
              kind === k ? "border-brand bg-brand text-on-brand" : "border-border bg-bg text-fg hover:border-brand",
            )}
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      {selected && (
        <>
          <Textarea
            aria-label="Melding"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={2000}
            rows={3}
            placeholder={selected.placeholder}
          />
          <input
            ref={input}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                const { blob } = await resizeImage(file, 1600, 0.82);
                setPhoto((prev) => {
                  if (prev) URL.revokeObjectURL(prev.url);
                  return { blob, url: URL.createObjectURL(blob) };
                });
              } catch {
                setPhoto(null);
              }
            }}
          />
          {photo ? (
            <div className="relative w-40 overflow-hidden rounded-md">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={photo.url} alt="" className="aspect-[4/3] w-full object-cover" />
              <button
                type="button"
                onClick={() => setPhoto(null)}
                aria-label="Fjern bildet"
                className="absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full bg-fg/80 text-fg-inverse"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div>
              <Button type="button" variant="ghost" onClick={() => input.current?.click()}>
                <Camera aria-hidden="true" /> Legg ved bilde
              </Button>
            </div>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="cleaner-name">Ditt navn (valgfritt)</Label>
            <Input id="cleaner-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" />
          </div>
          {state === "failed" && (
            <p role="alert" className="text-sm font-medium text-danger">
              Meldingen ble ikke sendt. Sjekk dekningen og prøv igjen.
            </p>
          )}
          <Button type="submit" size="lg" disabled={!canSend || state === "sending"}>
            {state === "sending" && <Loader2 className="animate-spin" aria-hidden="true" />}
            Send til verten
          </Button>
        </>
      )}
    </form>
  );
}

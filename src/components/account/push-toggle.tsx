"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

type Support = "checking" | "ready" | "ios-install" | "unsupported" | "blocked" | "dev";

/** Push notifications on this phone or computer: problems, bookings, requests — the moment they happen. */
export function PushToggle() {
  const [support, setSupport] = useState<Support>("checking");
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let next: Support = "ready";
      let subscribed = false;
      if (process.env.NODE_ENV !== "production" || !PUBLIC_KEY) next = "dev";
      else if (!("serviceWorker" in navigator)) next = "unsupported";
      else if (!("PushManager" in window)) {
        // iPhone and iPad only allow push for apps added to the home screen.
        next = /iPhone|iPad|iPod/.test(navigator.userAgent) ? "ios-install" : "unsupported";
      } else if (Notification.permission === "denied") next = "blocked";
      else {
        const registration = await navigator.serviceWorker.getRegistration("/");
        subscribed = Boolean(await registration?.pushManager.getSubscription());
      }
      if (!cancelled) {
        setSupport(next);
        setOn(subscribed);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const enable = async () => {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setSupport(permission === "denied" ? "blocked" : "ready");
      return false;
    }
    const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    const subscription =
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUBLIC_KEY) }));
    const res = await fetch("/api/host/push", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(subscription.toJSON()),
    });
    return res.ok;
  };

  const disable = async () => {
    const registration = await navigator.serviceWorker.getRegistration("/");
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await fetch(`/api/host/push?endpoint=${encodeURIComponent(subscription.endpoint)}`, { method: "DELETE" });
      await subscription.unsubscribe();
    }
    return true;
  };

  const note: Record<Exclude<Support, "ready" | "checking">, string> = {
    "ios-install": "På iPhone: trykk Del → «Legg til på Hjem-skjerm», åpne Hostwell derfra og slå på varsler her.",
    unsupported: "Denne nettleseren støtter ikke push-varsler. Prøv Chrome, Edge, Firefox eller Safari.",
    blocked: "Varsler er blokkert for Hostwell i nettleseren. Tillat dem i nettleserinnstillingene, og prøv igjen.",
    dev: "Push-varsler virker på den publiserte siden.",
  };

  return (
    <div className="grid gap-2">
      <label className="flex items-start justify-between gap-6">
        <span>
          <span className="block text-sm font-medium text-fg">Push-varsler på denne enheten</span>
          <span className="block text-sm text-fg-muted">
            Med en gang en gjest melder fra, en booking kommer inn eller noen ber om et tillegg – også når Hostwell er lukket.
          </span>
        </span>
        <Switch
          checked={on}
          disabled={support !== "ready" || busy}
          onCheckedChange={async (next) => {
            setBusy(true);
            try {
              const ok = next ? await enable() : await disable();
              if (ok) {
                setOn(next);
                toast.success(next ? "Push-varsler er slått på for denne enheten" : "Push-varsler er slått av");
              } else if (next) toast.error("Fikk ikke slått på varsler. Prøv igjen.");
            } catch {
              toast.error("Fikk ikke slått på varsler. Prøv igjen.");
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      {support !== "ready" && support !== "checking" && <p className="text-sm text-fg-subtle">{note[support]}</p>}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { setEmailAlerts } from "@/lib/actions/notifications";

export function EmailAlertsToggle({ enabled }: { enabled: boolean }) {
  const [on, setOn] = useState(enabled);
  const [pending, startTransition] = useTransition();
  return (
    <label className="flex items-start justify-between gap-6">
      <span>
        <span className="block text-sm font-medium text-fg">E-post ved viktige varsler</span>
        <span className="block text-sm text-fg-muted">
          Når en gjest melder fra om et problem, eller vaskehjelpen rapporterer noe som er ødelagt eller må fylles på.
          Alle varsler finner du uansett under Varsler.
        </span>
      </span>
      <Switch
        checked={on}
        disabled={pending}
        onCheckedChange={(next) => {
          setOn(next);
          startTransition(async () => {
            const result = await setEmailAlerts(next);
            if (!result.ok) {
              setOn(!next);
              toast.error(result.message);
            } else toast.success(next ? "E-postvarsler er slått på" : "E-postvarsler er slått av");
          });
        }}
      />
    </label>
  );
}

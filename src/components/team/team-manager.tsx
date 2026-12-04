"use client";

import { Loader2, Mail, Trash2, UserPlus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CopyButton } from "@/components/common/copy-button";
import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { inviteMember, removeMember, revokeInvite } from "@/lib/actions/team";
import type { TeamMember } from "@/lib/data/team";
import { timeAgo } from "@/lib/format";

const ROLE_LABEL = { owner: "Eier", admin: "Administrator", member: "Medlem" } as const;

export function TeamManager({
  team,
  invites,
  canManage,
  siteUrl,
}: {
  team: TeamMember[];
  invites: { id: string; email: string; role: string; token: string; created_at: string }[];
  canManage: boolean;
  siteUrl: string;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="grid gap-10">
      <section aria-labelledby="members-heading" className="grid gap-3">
        <h2 id="members-heading" className="font-display-tight text-xl text-fg">
          Med i vertskapet
        </h2>
        <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
          {team.map((m) => (
            <li key={m.userId} className="flex items-center gap-3 px-4 py-3">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft font-medium text-brand"
              >
                {(m.name ?? m.email ?? "?").charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-fg">
                  {m.name ?? m.email}
                  {m.you && <span className="ml-2 text-sm font-normal text-fg-subtle">(deg)</span>}
                </p>
                {m.name && <p className="truncate text-sm text-fg-subtle">{m.email}</p>}
              </div>
              <span className="rounded-full bg-surface-sunken px-2 py-0.5 text-xs font-medium text-fg-muted">{ROLE_LABEL[m.role]}</span>
              {canManage && !m.you && m.role !== "owner" && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Fjern ${m.name ?? m.email}`}
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await removeMember(m.userId);
                      if (!result.ok) toast.error(result.message);
                      else toast.success("Fjernet fra vertskapet");
                    })
                  }
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {canManage && (
        <section aria-labelledby="invite-heading" className="grid gap-3">
          <div>
            <h2 id="invite-heading" className="font-display-tight text-xl text-fg">
              Inviter en medvert
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-fg-muted">
              Partner, medvert eller utleiebyrå: de får tilgang til alle stedene, bookingene og varslene her.
            </p>
          </div>
          <form
            className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-[minmax(0,1fr)_11rem_auto] sm:items-start"
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              startTransition(async () => {
                const result = await inviteMember({ email, role });
                if (!result.ok) {
                  setError(result.message);
                  return;
                }
                setEmail("");
                toast.success(
                  result.data.emailed
                    ? `Invitasjonen er sendt til ${email}.`
                    : "Invitasjonen er laget – kopier lenken under og send den selv.",
                );
              });
            }}
          >
            <Field id="invite-email" label="E-post" error={error ?? undefined}>
              <Input
                id="invite-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="off"
                aria-invalid={Boolean(error)}
              />
            </Field>
            <Field
              id="invite-role"
              label="Tilgang"
              hint={role === "admin" ? "Kan også invitere og slette steder." : "Jobber med stedene og bookingene."}
            >
              <Select value={role} onValueChange={(v) => setRole(v as "member" | "admin")}>
                <SelectTrigger id="invite-role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Medlem</SelectItem>
                  <SelectItem value="admin">Administrator</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Button type="submit" disabled={pending || !email} className="sm:mt-[1.625rem]">
              {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <UserPlus aria-hidden="true" />}
              Inviter
            </Button>
          </form>

          {invites.length > 0 && (
            <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
              {invites.map((inv) => (
                <li key={inv.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <Mail className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="truncate text-sm font-medium text-fg">{inv.email}</p>
                    <p className="text-xs text-fg-subtle">Invitert {timeAgo(inv.created_at)} · venter på svar</p>
                  </div>
                  <CopyButton value={`${siteUrl}/invite/${inv.token}`} size="sm" label="Kopier lenke" />
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const result = await revokeInvite(inv.id);
                        if (!result.ok) toast.error(result.message);
                      })
                    }
                  >
                    Trekk tilbake
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

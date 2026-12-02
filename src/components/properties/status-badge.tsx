import { cn } from "@/lib/utils";
import type { Enums } from "@/lib/supabase/database.types";

export function StatusBadge({ status, className }: { status: Enums<"property_status">; className?: string }) {
  const published = status === "published";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
        published ? "bg-success-soft text-success" : "bg-surface-sunken text-fg-muted",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", published ? "bg-success" : "border border-fg-subtle")}
      />
      {published ? "Publisert" : status === "archived" ? "Arkivert" : "Utkast"}
    </span>
  );
}

import { cn } from "@/lib/utils";

/** Segmented completeness meter — one segment per readiness check. */
export function ReadinessMeter({
  done,
  total,
  className,
  label = true,
}: {
  done: number;
  total: number;
  className?: string;
  label?: boolean;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <div
        role="meter"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label={`Guiden er ${done} av ${total} punkter komplett`}
        className="flex gap-0.5"
      >
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              i < done ? "bg-brand" : "bg-surface-strong",
            )}
          />
        ))}
      </div>
      {label && (
        <p className="text-xs text-fg-subtle">
          {done} av {total} punkter
        </p>
      )}
    </div>
  );
}

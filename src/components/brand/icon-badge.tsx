import { cn } from "@/lib/utils";

/** Line icon in a soft-sage circle — the brand board's icon treatment. */
export function IconBadge({
  icon: Icon,
  className,
  size = "md",
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-brand-muted/40 bg-surface-sunken text-brand",
        size === "sm" && "size-9 [&_svg]:size-4",
        size === "md" && "size-11 [&_svg]:size-5",
        size === "lg" && "size-14 [&_svg]:size-6",
        className,
      )}
    >
      <Icon strokeWidth={1.6} />
    </span>
  );
}

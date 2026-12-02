import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** Mark: a roofline over an open book — the cabin's guidebook. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-7 text-brand", className)}
    >
      <path d="M4 14.5 16 5l12 9.5" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M7 17.5c3.2-.9 6.2-.4 9 1.6 2.8-2 5.8-2.5 9-1.6V27c-3.2-.9-6.2-.4-9 1.6-2.8-2-5.8-2.5-9-1.6v-9.5Z"
        fill="currentColor"
        fillOpacity=".12"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M16 19.1v9.5" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="font-display-tight text-xl font-medium text-fg">{brand.name}</span>
    </span>
  );
}

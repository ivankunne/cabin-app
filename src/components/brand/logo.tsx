import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** Mark: a house roofline with an arched doorway (Hostwell brand board). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("size-7 text-brand", className)}>
      <path
        d="M5 27.5V13.6L16 4.5l11 9.1v13.9"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M11.8 27.5v-6.2a4.2 4.2 0 0 1 8.4 0v6.2" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, inverse }: { className?: string; inverse?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={inverse ? "text-on-brand" : undefined} />
      <span className={cn("font-display text-2xl leading-none", inverse ? "text-on-brand" : "text-brand")}>
        {brand.name}
      </span>
    </span>
  );
}

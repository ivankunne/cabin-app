import { cn } from "@/lib/utils";

/** Hand-drawn leaf sprig — a small organic accent from the brand board. */
export function Sprig({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={cn("size-14 text-brand-muted", className)}>
      <path d="M14 54C24 42 33 30 50 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M33 31c-1-8 3-15 12-18 1 9-3 15-12 18Z" fill="currentColor" fillOpacity=".55" />
      <path d="M26 40c-7-3-10-9-8-17 8 2 11 9 8 17Z" fill="currentColor" fillOpacity=".4" />
      <path d="M38 25c5-5 12-6 18-2-5 6-12 6-18 2Z" fill="currentColor" fillOpacity=".7" />
      <path d="M21 47c-6 1-11-2-13-8 6-2 11 1 13 8Z" fill="currentColor" fillOpacity=".3" />
    </svg>
  );
}

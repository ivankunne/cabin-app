"use client";

/** Jumps to a guide item and expands it. Plain anchor fallback without JS. */
export function ItemLink({ id, className, children }: { id: string; className?: string; children: React.ReactNode }) {
  return (
    <a
      href={`#item-${id}`}
      className={className}
      onClick={(e) => {
        const el = document.getElementById(`item-${id}`) as HTMLDetailsElement | null;
        if (!el) return;
        e.preventDefault();
        el.open = true;
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        el.querySelector("summary")?.focus({ preventScroll: true });
      }}
    >
      {children}
    </a>
  );
}

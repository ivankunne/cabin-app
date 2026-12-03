import { SiteFooter, SiteHeader } from "./site-chrome";

/** Shared layout for the privacy policy and terms: calm, readable, printable. */
export function LegalPage({
  title,
  intro,
  updated,
  children,
}: {
  title: string;
  intro: React.ReactNode;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader sectionLinks={false} />
      <main className="mx-auto max-w-(--container-guide) px-(--space-gutter) pt-8 pb-(--space-section)">
        <p className="eyebrow">Sist oppdatert {updated}</p>
        <h1 className="font-display-tight mt-3 text-3xl text-brand">{title}</h1>
        <div className="mt-5 text-lg text-fg-muted">{intro}</div>
        <div className="legal mt-12 grid gap-10 text-fg">{children}</div>
      </main>
      <SiteFooter />
    </>
  );
}

export function LegalSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="grid gap-3 border-t border-border pt-8">
      <h2 id={`${id}-title`} className="font-display text-2xl text-fg">
        {title}
      </h2>
      <div className="grid gap-3 text-fg-muted [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-fg [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

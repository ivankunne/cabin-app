import { ArrowRight, Mail } from "lucide-react";
import Link from "next/link";
import { Logo, LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { brand, operatorLine } from "@/lib/brand";

/** Public site header — landing page and legal pages. */
export function SiteHeader({ sectionLinks = true }: { sectionLinks?: boolean }) {
  return (
    <header className="mx-auto flex max-w-(--container-site) items-center justify-between gap-4 px-(--space-gutter) py-5">
      <Link href="/" aria-label={`${brand.name} – forside`} className="rounded-sm">
        <Logo />
      </Link>
      <nav aria-label="Hovedmeny" className="flex items-center gap-1 sm:gap-2">
        {sectionLinks && (
          <>
            <Link href="/#slik" className="hidden rounded-full px-3 py-2 text-sm text-fg-muted hover:text-fg md:inline">
              Slik fungerer det
            </Link>
            <Link href="/#faq" className="hidden rounded-full px-3 py-2 text-sm text-fg-muted hover:text-fg md:inline">
              Spørsmål og svar
            </Link>
          </>
        )}
        <Button variant="ghost" asChild>
          <Link href="/login">Logg inn</Link>
        </Button>
        <Button asChild>
          <Link href="/signup">
            Kom i gang <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </nav>
    </header>
  );
}

/** Public site footer: brand, contact, who runs the service, legal links. */
export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-(--container-site) gap-10 px-(--space-gutter) py-12 sm:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))]">
        <div>
          <div className="flex items-center gap-2.5">
            <LogoMark className="size-6" />
            <span className="font-display text-xl text-brand">{brand.name}</span>
          </div>
          <p className="mt-3 max-w-xs text-sm text-fg-muted">
            {brand.tagline}. Digital velkomstguide for hytter og feriehus i Norge og Norden.
          </p>
        </div>
        <div>
          <p className="eyebrow">Kontakt</p>
          <ul className="mt-3 grid gap-2 text-sm text-fg-muted">
            <li>
              <a href={`mailto:${brand.contactEmail}`} className="inline-flex items-center gap-1.5 hover:text-fg">
                <Mail className="size-4" aria-hidden="true" /> {brand.contactEmail}
              </a>
            </li>
            <li>{operatorLine()}</li>
            {brand.operator.address && <li>{brand.operator.address}</li>}
          </ul>
        </div>
        <div>
          <p className="eyebrow">Mer</p>
          <ul className="mt-3 grid gap-2 text-sm text-fg-muted">
            <li>
              <Link href={`/stay/${brand.demoSlug}`} className="hover:text-fg">
                Se en eksempelguide
              </Link>
            </li>
            <li>
              <Link href="/personvern" className="hover:text-fg">
                Personvernerklæring
              </Link>
            </li>
            <li>
              <Link href="/vilkar" className="hover:text-fg">
                Vilkår for bruk
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border-subtle">
        <p className="mx-auto max-w-(--container-site) px-(--space-gutter) py-5 text-xs text-fg-subtle">
          © {brand.name}. Vi bruker ingen sporings- eller reklamecookies.
        </p>
      </div>
    </footer>
  );
}

import { ArrowRight, BookOpen, EyeOff, MessageCircle, QrCode, Sparkles, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { GuidePreviewIllustration } from "@/components/auth/guide-preview-illustration";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { brand } from "@/lib/brand";
import { siteUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: { absolute: `${brand.name} – digital velkomstguide for hytte- og ferieutleie` },
  description:
    "Lag en vakker digital guide til hytta eller ferieboligen din. Gjestene finner innsjekk, Wi-Fi, husregler og tips uten app – og får svar fra guiden din døgnet rundt.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "nb_NO",
    siteName: brand.name,
    title: `${brand.name} – alt gjestene trenger, på ett sted`,
    description: "Digital velkomstguide for hytte- og ferieutleie. Ingen app for gjestene.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: brand.name,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "nb-NO",
  url: siteUrl(),
  description: brand.description,
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="mx-auto flex max-w-(--container-app) items-center justify-between px-(--space-gutter) py-5">
        <Link href="/" aria-label={`${brand.name} – forside`} className="rounded-sm">
          <Logo />
        </Link>
        <nav aria-label="Konto" className="flex items-center gap-2">
          <Button variant="ghost" asChild>
            <Link href="/login">Logg inn</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">Kom i gang</Link>
          </Button>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-(--container-app) items-center gap-16 px-(--space-gutter) pt-(--space-section) pb-(--space-section) lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div>
            <p className="eyebrow">For hytte- og ferieutleie</p>
            <h1 className="font-display-tight mt-4 text-display text-fg">
              Gjestene finner svaret <em className="text-brand">selv</em>.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-fg-muted">
              Samle innsjekk, Wi-Fi, husregler, badstue-instruksjoner og dine beste tips i én vakker guide. Gjestene åpner
              den med en lenke eller QR-kode – ingen app, ingen innlogging.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Button size="lg" asChild>
                <Link href="/signup">
                  Lag din guide <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <p className="text-sm text-fg-subtle">Gratis mens vi er i beta.</p>
            </div>
          </div>
          <div className="flex justify-center lg:justify-end">
            <GuidePreviewIllustration />
          </div>
        </section>

        <section aria-labelledby="how" className="border-y border-border bg-surface-sunken">
          <div className="mx-auto grid max-w-(--container-app) gap-12 px-(--space-gutter) py-(--space-section) lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <h2 id="how" className="font-display-tight text-3xl text-fg">
              Satt opp på en kveld. <br className="hidden sm:block" />
              Til nytte hele sesongen.
            </h2>
            <ol className="grid gap-10 sm:grid-cols-3 sm:gap-8">
              {[
                {
                  icon: Sparkles,
                  title: "Del det du har",
                  text: "Lim inn velkomstbrevet, last opp husmanualen eller ta bilde av bruksanvisninger. Assistenten lager et ryddig utkast.",
                },
                {
                  icon: BookOpen,
                  title: "Se over og publiser",
                  text: "Du godkjenner alt før det blir synlig. Det viktigste kommer først – du kan forbedre resten underveis.",
                },
                {
                  icon: QrCode,
                  title: "Del lenken",
                  text: "I bookingmeldingen og på et QR-kort i hytta. Endrer du noe, oppdateres guiden med en gang.",
                },
              ].map(({ icon: Icon, title, text }, index) => (
                <li key={title}>
                  <span className="font-display-tight text-3xl text-accent">{index + 1}</span>
                  <h3 className="mt-3 flex items-center gap-2 font-medium text-fg">
                    <Icon className="size-4 text-brand" aria-hidden="true" /> {title}
                  </h3>
                  <p className="mt-2 text-fg-muted">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="why" className="mx-auto max-w-(--container-app) px-(--space-gutter) py-(--space-section)">
          <h2 id="why" className="font-display-tight max-w-2xl text-3xl text-fg">
            Skriv det én gang. Det brukes overalt.
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-fg-muted">
            Informasjonen om stedet ditt lever ett sted. Den vises i guiden, og den samme kunnskapen brukes når gjester
            stiller spørsmål.
          </p>
          <dl className="mt-14 grid gap-x-12 gap-y-10 md:grid-cols-3">
            {[
              {
                icon: MessageCircle,
                title: "Svar døgnet rundt",
                text: "Gjestene kan spørre om badstuen eller parkeringen. Svarene kommer fra din guide – og står det ikke der, sier assistenten ifra i stedet for å gjette.",
              },
              {
                icon: TrendingUp,
                title: "Lær av spørsmålene",
                text: "Se hva gjestene lurer på og hva guiden manglet svar på. Fyll hullene med ett klikk, så slipper neste gjest å spørre.",
              },
              {
                icon: EyeOff,
                title: "Private notater forblir private",
                text: "Notater om vask, vedlikehold og leverandører ligger trygt bak innlogging og blir aldri vist til gjester.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="border-t border-fg pt-5">
                <dt className="flex items-center gap-2 font-medium text-fg">
                  <Icon className="size-4 text-brand" aria-hidden="true" /> {title}
                </dt>
                <dd className="mt-2 text-fg-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mx-auto max-w-(--container-app) px-(--space-gutter) pb-(--space-section)">
          <div className="rounded-xl bg-brand px-8 py-12 text-on-brand sm:px-12">
            <h2 className="font-display-tight max-w-xl text-3xl">Klar for neste gjest?</h2>
            <p className="mt-3 max-w-xl text-on-brand/85">
              Start med ett sted. Du trenger bare et navn for å begynne.
            </p>
            <Button size="lg" variant="secondary" className="mt-8 bg-bg text-fg hover:bg-surface" asChild>
              <Link href="/signup">
                Lag din guide <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-(--container-app) flex-wrap items-center justify-between gap-4 px-(--space-gutter) py-8 text-sm text-fg-subtle">
          <Logo className="[&_span]:text-base" />
          <p>Laget for verter i Norge og Norden.</p>
        </div>
      </footer>
    </>
  );
}

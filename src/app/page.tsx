import {
  ArrowRight,
  BarChart3,
  Heart,
  House,
  Languages,
  MapPin,
  MessageCircle,
  ScrollText,
  ShieldCheck,
  WifiIcon,
  WifiOff,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { photos } from "@/assets/photos";
import { IconBadge } from "@/components/brand/icon-badge";
import { Sprig } from "@/components/brand/sprig";
import { SiteFooter, SiteHeader } from "@/components/marketing/site-chrome";
import { Button } from "@/components/ui/button";
import { brand } from "@/lib/brand";
import { siteUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: { absolute: `${brand.name} – digital velkomstguide for hytter og feriehus` },
  description:
    "Samle innsjekk, Wi-Fi, husregler og dine beste tips i én vakker guide. Gjestene åpner den med en lenke eller QR-kode – uten app – og får svar døgnet rundt, også uten nett.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "nb_NO",
    siteName: brand.name,
    title: `${brand.name} – ${brand.tagline}`,
    description: "Digital velkomstguide for hytter og feriehus. Ingen app for gjestene.",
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <SiteHeader />
      <main>
        <Hero />
        <Mission />
        <ForHosts />
        <ForGuests />
        <HowItWorks />
        <Places />
        <Faq />
        <ClosingCta />
      </main>
      <SiteFooter />
    </>
  );
}

function Hero() {
  return (
    <section className="mx-auto grid max-w-(--container-site) items-center gap-12 px-(--space-gutter) pt-6 pb-(--space-section) lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16 lg:pt-10">
      <div className="max-w-xl">
        <p className="eyebrow">Digital velkomstguide for hytter og feriehus</p>
        <h1 className="font-display-tight mt-5 text-display text-brand">
          Gjestfrihet,
          <br />
          <em className="text-accent-decor">gjort enkelt.</em>
        </h1>
        <span className="mt-8 block h-0.5 w-16 bg-brand-muted" aria-hidden="true" />
        <p className="mt-6 text-lg text-fg-muted">
          En bedre opplevelse for deg som vert. Et bedre opphold for gjestene. Samle innsjekk, Wi-Fi, husregler og
          dine beste tips i én guide – gjestene åpner den med en lenke eller QR-kode, uten app.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Button size="lg" asChild>
            <Link href="/signup">
              Lag guiden din <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href={`/stay/${brand.demoSlug}`}>Se en eksempelguide</Link>
          </Button>
        </div>
        <p className="mt-5 text-sm text-fg-subtle">Gratis mens vi er i beta. Ingen kort.</p>
      </div>

      <div className="relative">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl shadow-lg sm:aspect-square lg:aspect-[4/5]">
          <Image
            src={photos.heroBoathouseDusk}
            alt="Et naust ved et stille vann i skumringen"
            fill
            priority
            placeholder="blur"
            sizes="(min-width: 64rem) 40rem, 100vw"
            className="object-cover"
          />
        </div>
        {/* Real guide UI, shown as it appears on a guest's phone */}
        <div className="absolute -bottom-8 -left-4 w-[min(19rem,80%)] rounded-xl border border-border bg-surface p-4 shadow-lg sm:-left-10">
          <div className="flex gap-3">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-lg">
              <Image src={photos.fjordGrassRoofs} alt="" fill sizes="4rem" className="object-cover" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-lg leading-tight text-fg">Velkommen til Fjellro!</p>
              <p className="mt-1 text-xs text-fg-muted">Her finner du alt du trenger under oppholdet.</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-surface-sunken px-3 py-2 text-sm">
            <WifiIcon className="size-4 text-brand" aria-hidden="true" />
            <span className="text-fg-muted">Wi-Fi</span>
            <span className="ml-auto font-mono text-fg">fjellro-gjest</span>
          </div>
        </div>
        <div className="absolute -top-5 -right-3 hidden max-w-56 rounded-xl border border-border bg-surface px-4 py-3 shadow-md sm:block">
          <p className="text-xs text-fg-subtle">Gjest spør</p>
          <p className="text-sm text-fg">Hvor lenge tar badstuen å varme opp?</p>
        </div>
      </div>
    </section>
  );
}

const BENEFITS = [
  { icon: Heart, title: "Fornøyde gjester", text: "Alt de trenger er lett å finne – på deres eget språk." },
  { icon: ShieldCheck, title: "Færre spørsmål", text: "Gjestene finner svarene selv, også midt på natten." },
  { icon: BarChart3, title: "Nyttig innsikt", text: "Se hva gjestene lurer på, og gjør guiden bedre over tid." },
];

function Mission() {
  return (
    <section className="mx-auto grid max-w-(--container-site) gap-5 px-(--space-gutter) pb-(--space-section) lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
      <div className="rounded-2xl bg-surface-sunken p-8 sm:p-10">
        <p className="eyebrow">Vårt oppdrag</p>
        <h2 className="font-display-tight mt-4 text-3xl text-brand">Få hvert opphold til å føles som hjemme.</h2>
        <span className="mt-6 block h-0.5 w-14 bg-brand-muted" aria-hidden="true" />
        <p className="mt-6 max-w-md text-fg-muted">
          {brand.name} hjelper deg å dele riktig informasjon, svare på gjestenes spørsmål og skape bedre opphold – uten
          ekstra arbeid.
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-surface p-8 sm:p-10">
        <p className="eyebrow">Det du får</p>
        <ul className="mt-6 grid gap-6">
          {BENEFITS.map((benefit) => (
            <li key={benefit.title} className="flex gap-4">
              <IconBadge icon={benefit.icon} />
              <div>
                <p className="font-display text-xl text-fg">{benefit.title}</p>
                <p className="mt-0.5 text-fg-muted">{benefit.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ForHosts() {
  return (
    <section className="mx-auto grid max-w-(--container-site) gap-5 px-(--space-gutter) pb-(--space-section) lg:grid-cols-2">
      <div className="flex flex-col justify-between rounded-2xl bg-brand p-8 text-on-brand sm:p-12">
        <div>
          <p className="eyebrow text-brand-muted">For verter</p>
          <h2 className="font-display-tight mt-4 text-3xl">En smartere måte å ønske gjestene velkommen på.</h2>
          <span className="mt-6 block h-0.5 w-14 bg-brand-muted" aria-hidden="true" />
          <p className="mt-6 max-w-md text-on-brand/85">
            Lim inn velkomstbrevet eller husmanualen du allerede har. Det deles opp i en ryddig guide du ser over før
            noe publiseres. Skriv det én gang – det brukes i guiden, i svarene og på alle språk.
          </p>
        </div>
        <div className="mt-10">
          <Button size="lg" variant="secondary" className="bg-bg text-brand hover:bg-surface" asChild>
            <Link href="/signup">
              Kom i gang <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
      <div className="relative min-h-80 overflow-hidden rounded-2xl">
        <Image
          src={photos.cabinInteriorStove}
          alt="Lun tømmerhytte med vedovn og kaffe på bordet"
          fill
          placeholder="blur"
          sizes="(min-width: 64rem) 38rem, 100vw"
          className="object-cover"
        />
      </div>
    </section>
  );
}

const GUEST_FEATURES = [
  { icon: House, label: "Innsjekk" },
  { icon: WifiIcon, label: "Wi-Fi" },
  { icon: ScrollText, label: "Husregler" },
  { icon: MapPin, label: "Lokale tips" },
];

function ForGuests() {
  return (
    <section id="gjester" aria-labelledby="guests-heading" className="scroll-mt-8 bg-surface-sunken py-(--space-section)">
      <div className="mx-auto grid max-w-(--container-site) items-center gap-12 px-(--space-gutter) lg:grid-cols-2 lg:gap-20">
        <div className="relative order-2 aspect-[4/3] overflow-hidden rounded-2xl shadow-md lg:order-1">
          <Image
            src={photos.guestPhoneBlanket}
            alt="En gjest med mobilen i fanget under et strikket pledd"
            fill
            placeholder="blur"
            sizes="(min-width: 64rem) 38rem, 100vw"
            className="object-cover"
          />
        </div>
        <div className="order-1 lg:order-2">
          <p className="eyebrow">For gjestene</p>
          <h2 id="guests-heading" className="font-display-tight mt-4 text-3xl text-brand">
            Alt de trenger, rett i lomma.
          </h2>
          <p className="mt-5 max-w-lg text-fg-muted">
            Ingen app, ingen innlogging. Gjestene skanner QR-koden ved døra og finner svaret med en gang – også når
            dekningen på hytta er dårlig.
          </p>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {GUEST_FEATURES.map((feature) => (
              <li key={feature.label} className="flex flex-col items-center gap-2 rounded-xl bg-bg px-2 py-4 text-center text-sm text-fg">
                <IconBadge icon={feature.icon} />
                {feature.label}
              </li>
            ))}
          </ul>
          <ul className="mt-8 grid gap-3 text-fg-muted">
            <li className="flex items-start gap-3">
              <MessageCircle className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
              Svar på spørsmål døgnet rundt – rett fra guiden din, aldri gjetning.
            </li>
            <li className="flex items-start gap-3">
              <Languages className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
              På norsk, engelsk, tysk, nederlandsk, fransk og spansk.
            </li>
            <li className="flex items-start gap-3">
              <WifiOff className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
              Lagres på telefonen og virker uten nett.
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  ["Del det du har", "Lim inn velkomstbrevet eller husmanualen. Det deles opp i et ryddig utkast du ser over."],
  ["Se over og publiser", "Du godkjenner alt før gjestene ser det. Det viktigste først – resten kan komme etter hvert."],
  ["Del lenken", "I bookingmeldingen og på et QR-kort i hytta. Endrer du noe, oppdateres guiden med en gang."],
] as const;

function HowItWorks() {
  return (
    <section
      id="slik"
      aria-labelledby="how-heading"
      className="mx-auto max-w-(--container-site) scroll-mt-8 px-(--space-gutter) py-(--space-section)"
    >
      <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <div>
          <p className="eyebrow">Slik fungerer det</p>
          <h2 id="how-heading" className="font-display-tight mt-4 text-3xl text-brand">
            Satt opp på en kveld. Til nytte hele sesongen.
          </h2>
          <Sprig className="mt-8 hidden lg:block" />
        </div>
        <ol className="grid gap-10 sm:grid-cols-3 sm:gap-8">
          {STEPS.map(([title, text], index) => (
            <li key={title} className="border-t border-brand pt-5">
              <span className="font-display text-3xl text-accent-decor">{index + 1}</span>
              <h3 className="mt-2 font-display text-xl text-fg">{title}</h3>
              <p className="mt-2 text-fg-muted">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const PLACES = [
  {
    photo: photos.fjordGrassRoofs,
    alt: "Hytter med torvtak over en fjord",
    title: "Fjellhytta",
    text: "Badstue, vedovn og veien opp om vinteren.",
  },
  {
    photo: photos.redHouseFjord,
    alt: "Et rødt sjøhus på stolper i en bergvik",
    title: "Sjøbua",
    text: "Båten, kajakken og hvor man fisker best.",
  },
  {
    photo: photos.redCabinSnow,
    alt: "En rød hytte under snødekte fjell",
    title: "Feriehuset",
    text: "Varmepumpa, brøyting og nærmeste butikk.",
  },
];

function Places() {
  return (
    <section aria-labelledby="places-heading" className="mx-auto max-w-(--container-site) px-(--space-gutter) pb-(--space-section)">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Laget for norske steder</p>
          <h2 id="places-heading" className="font-display-tight mt-4 text-3xl text-brand">
            Hvert sted har sine egne små hemmeligheter.
          </h2>
        </div>
        <p className="max-w-sm text-fg-muted">
          Guiden samler det bare du vet – så gjestene slipper å ringe deg for å spørre.
        </p>
      </div>
      <ul className="mt-10 grid gap-5 md:grid-cols-3">
        {PLACES.map((place) => (
          <li key={place.title} className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
            <div className="relative aspect-[3/2]">
              <Image
                src={place.photo}
                alt={place.alt}
                fill
                placeholder="blur"
                sizes="(min-width: 48rem) 26rem, 100vw"
                className="object-cover"
              />
            </div>
            <div className="p-5">
              <p className="font-display text-xl text-fg">{place.title}</p>
              <p className="mt-1 text-sm text-fg-muted">{place.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const FAQ = [
  {
    q: "Må gjestene laste ned en app?",
    a: "Nei. Guiden er en vanlig nettside. Gjestene åpner den med lenken du sender eller QR-koden i hytta – uten app og uten innlogging.",
  },
  {
    q: "Virker guiden uten mobildekning?",
    a: "Ja. Når en gjest har åpnet guiden én gang, lagres den på telefonen. Dørkode, Wi-Fi og instruksjoner er tilgjengelige selv om dekningen forsvinner, og gjestene kan fortsatt stille spørsmål.",
  },
  {
    q: "Hvordan svarer guiden på spørsmål?",
    a: "Guiden søker i det du selv har skrevet og svarer med dine egne ord. Står ikke svaret i guiden, sier den ifra i stedet for å gjette – og du ser spørsmålet under Innsikt, så du kan legge til svaret.",
  },
  {
    q: "Hvilke språk støttes?",
    a: "Guiden vises på norsk, engelsk, tysk, nederlandsk, fransk og spansk. Du skriver på norsk, og teksten oversettes automatisk. Du kan rette oversettelsene selv.",
  },
  {
    q: "Ser gjestene de private notatene mine?",
    a: "Aldri. Driftsnotater, utkast og forslag du ikke har godkjent er skjult for gjestene – det er sikret i databasen, ikke bare i visningen.",
  },
  {
    q: "Hva koster det?",
    a: "Hostwell er gratis mens vi er i beta. Kommer det betalte planer, får du beskjed i god tid og velger selv om du vil fortsette.",
  },
  {
    q: "Kan jeg ha flere steder?",
    a: "Ja. Du kan legge til så mange hytter og feriehus du vil, hver med sin egen guide, lenke og QR-kode.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
};

function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="mx-auto max-w-(--container-site) scroll-mt-8 px-(--space-gutter) pb-(--space-section)">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <div>
          <p className="eyebrow">Spørsmål og svar</p>
          <h2 id="faq-heading" className="font-display-tight mt-4 text-3xl text-brand">
            Det verter ofte lurer på.
          </h2>
          <p className="mt-5 text-fg-muted">
            Finner du ikke svaret? Skriv til{" "}
            <a href={`mailto:${brand.contactEmail}`} className="text-brand underline underline-offset-4">
              {brand.contactEmail}
            </a>
            .
          </p>
        </div>
        <div className="divide-y divide-border border-y border-border">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group py-1">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-xl text-fg [&::-webkit-details-marker]:hidden">
                {q}
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border-strong text-brand transition-transform transition-base group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="pb-5 text-fg-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function ClosingCta() {
  return (
    <section className="mx-auto max-w-(--container-site) px-(--space-gutter) pb-(--space-section)">
      <div className="relative overflow-hidden rounded-2xl bg-sand px-8 py-14 sm:px-14">
        <Sprig className="absolute top-8 right-8 hidden size-24 sm:block" />
        <p className="font-display-tight text-3xl text-brand italic">«{brand.tagline}.»</p>
        <p className="mt-4 max-w-lg text-fg-muted">
          Start med ett sted. Du trenger bare et navn for å begynne – resten kan du bygge i ditt eget tempo.
        </p>
        <Button size="lg" className="mt-8" asChild>
          <Link href="/signup">
            Lag guiden din <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  );
}

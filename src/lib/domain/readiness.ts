import type { KnowledgeCategory } from "./categories";

/**
 * Guide readiness — what a guest is most likely to need, checked against the
 * property's approved knowledge. Drives the setup checklist and the
 * completeness indicator. Nothing here blocks publishing: a host can publish
 * a useful guide early and improve it over time.
 */

type ReadinessInput = {
  property: {
    wifi_network: string | null;
    check_in_time: string | null;
    check_out_time: string | null;
    host_phone: string | null;
    host_email: string | null;
  };
  photoCount: number;
  /** Published, guest-visible item counts per category. */
  publishedByCategory: Partial<Record<KnowledgeCategory, number>>;
};

export type ReadinessCheck = {
  key: string;
  label: string;
  description: string;
  done: boolean;
  /** Essential checks are the ones guests ask about first. */
  essential: boolean;
  /** Where the host fixes it: a details-form anchor or a guide category. */
  target: { kind: "details"; anchor: string } | { kind: "guide"; category: KnowledgeCategory };
};

export function computeReadiness({ property, photoCount, publishedByCategory }: ReadinessInput) {
  const has = (category: KnowledgeCategory) => (publishedByCategory[category] ?? 0) > 0;

  const checks: ReadinessCheck[] = [
    {
      key: "arrival",
      label: "Ankomst og innsjekk",
      description: "Hvordan gjestene finner frem og kommer seg inn.",
      done: has("arrival"),
      essential: true,
      target: { kind: "guide", category: "arrival" },
    },
    {
      key: "wifi",
      label: "Wi-Fi",
      description: "Nettverksnavn og passord – det mest stilte spørsmålet.",
      done: Boolean(property.wifi_network),
      essential: true,
      target: { kind: "details", anchor: "wifi" },
    },
    {
      key: "contact",
      label: "Kontaktinfo",
      description: "Telefon eller e-post gjestene kan bruke hvis noe skjer.",
      done: Boolean(property.host_phone || property.host_email),
      essential: true,
      target: { kind: "details", anchor: "contact" },
    },
    {
      key: "times",
      label: "Inn- og utsjekkstid",
      description: "Når gjestene kan komme, og når de må være ute.",
      done: Boolean(property.check_in_time && property.check_out_time),
      essential: true,
      target: { kind: "details", anchor: "times" },
    },
    {
      key: "home",
      label: "Bruk av huset",
      description: "Oppvarming, badstue, peis og utstyr som trenger forklaring.",
      done: has("home"),
      essential: false,
      target: { kind: "guide", category: "home" },
    },
    {
      key: "rules",
      label: "Husregler",
      description: "Det gjestene må respektere under oppholdet.",
      done: has("rules"),
      essential: false,
      target: { kind: "guide", category: "rules" },
    },
    {
      key: "departure",
      label: "Avreise",
      description: "Hva som skal gjøres før gjestene drar.",
      done: has("departure"),
      essential: false,
      target: { kind: "guide", category: "departure" },
    },
    {
      key: "safety",
      label: "Sikkerhet",
      description: "Brannslukker, nødnumre og nærmeste legevakt.",
      done: has("safety"),
      essential: false,
      target: { kind: "guide", category: "safety" },
    },
    {
      key: "local",
      label: "Anbefalinger i nærheten",
      description: "Dine beste tips – det gjestene ikke finner på Google.",
      done: has("local"),
      essential: false,
      target: { kind: "guide", category: "local" },
    },
    {
      key: "photos",
      label: "Bilder",
      description: "Minst ett bilde gjør guiden gjenkjennelig.",
      done: photoCount > 0,
      essential: false,
      target: { kind: "details", anchor: "photos" },
    },
  ];

  const done = checks.filter((c) => c.done).length;
  const essentialsDone = checks.filter((c) => c.essential).every((c) => c.done);

  return { checks, done, total: checks.length, essentialsDone };
}

export type Readiness = ReturnType<typeof computeReadiness>;

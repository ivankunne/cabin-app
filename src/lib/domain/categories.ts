import type { GuestLocale } from "@/lib/i18n/guest-locale";
import type { Enums } from "@/lib/supabase/database.types";

export type KnowledgeCategory = Enums<"knowledge_category">;
export type GuestCategory = Exclude<KnowledgeCategory, "operations">;

type CategoryMeta = {
  /** Host-facing label (nb). */
  label: string;
  /** What belongs here — shown as a hint in the editor. */
  hint: string;
  /** Prompt used to invite the host to add the first item. */
  emptyPrompt: string;
  guestLabel: Record<GuestLocale, string>;
};

export const CATEGORY_META: Record<KnowledgeCategory, CategoryMeta> = {
  arrival: {
    label: "Ankomst",
    hint: "Veibeskrivelse, nøkler eller kode, parkering og første inntrykk.",
    emptyPrompt: "Hvordan finner gjestene frem, og hvordan kommer de inn?",
    guestLabel: { nb: "Ankomst", en: "Arrival", de: "Ankunft", nl: "Aankomst", fr: "Arrivée", es: "Llegada" },
  },
  home: {
    label: "I huset",
    hint: "Oppvarming, badstue, peis, kjøkken, TV og annet utstyr.",
    emptyPrompt: "Hva må gjestene vite for å bruke huset – badstue, peis, varme?",
    guestLabel: { nb: "I huset", en: "Around the house", de: "Im Haus", nl: "In het huis", fr: "Dans la maison", es: "En la casa" },
  },
  rules: {
    label: "Husregler",
    hint: "Dyr, røyking, støy, besøk og annet gjestene må respektere.",
    emptyPrompt: "Hvilke regler gjelder under oppholdet?",
    guestLabel: { nb: "Husregler", en: "House rules", de: "Hausregeln", nl: "Huisregels", fr: "Règles de la maison", es: "Normas de la casa" },
  },
  departure: {
    label: "Avreise",
    hint: "Hva gjestene skal gjøre før de drar: søppel, oppvask, nøkler.",
    emptyPrompt: "Hva skal gjestene gjøre før de reiser?",
    guestLabel: { nb: "Avreise", en: "Check-out", de: "Abreise", nl: "Vertrek", fr: "Départ", es: "Salida" },
  },
  local: {
    label: "I nærheten",
    hint: "Spisesteder, butikker, turer, aktiviteter og transport.",
    emptyPrompt: "Hva anbefaler du i nærområdet?",
    guestLabel: { nb: "I nærheten", en: "Nearby", de: "In der Nähe", nl: "In de buurt", fr: "À proximité", es: "Cerca" },
  },
  safety: {
    label: "Sikkerhet",
    hint: "Nødnumre, brannslukker, førstehjelp og nærmeste legevakt.",
    emptyPrompt: "Hvor er brannslukkeren, og hvem ringer man ved en nødsituasjon?",
    guestLabel: { nb: "Sikkerhet og nødinfo", en: "Safety & emergencies", de: "Sicherheit & Notfälle", nl: "Veiligheid & noodgevallen", fr: "Sécurité & urgences", es: "Seguridad y emergencias" },
  },
  about: {
    label: "Om stedet",
    hint: "Historie, planløsning, tilgjengelighet og det som gjør stedet spesielt.",
    emptyPrompt: "Hva gjør stedet ditt spesielt?",
    guestLabel: { nb: "Om stedet", en: "About the place", de: "Über die Unterkunft", nl: "Over het verblijf", fr: "À propos du logement", es: "Sobre el alojamiento" },
  },
  operations: {
    label: "Drift",
    hint: "Vasking, vedlikehold, leverandører og påfyll. Vises aldri for gjester.",
    emptyPrompt: "Notater til deg selv og de som hjelper deg – helt privat.",
    guestLabel: { nb: "", en: "", de: "", nl: "", fr: "", es: "" },
  },
};

/** Order of sections in the guest guide. */
export const GUEST_CATEGORY_ORDER: GuestCategory[] = [
  "arrival",
  "home",
  "rules",
  "departure",
  "local",
  "safety",
  "about",
];

/** Order in the host editor: guest sections, then the private area. */
export const HOST_CATEGORY_ORDER: KnowledgeCategory[] = [...GUEST_CATEGORY_ORDER, "operations"];

export const KNOWLEDGE_CATEGORIES = HOST_CATEGORY_ORDER as [KnowledgeCategory, ...KnowledgeCategory[]];

export const LOCAL_KINDS = {
  restaurant: { nb: "Spisested", en: "Restaurant", de: "Restaurant", nl: "Restaurant", fr: "Restaurant", es: "Restaurante" },
  cafe: { nb: "Kafé", en: "Café", de: "Café", nl: "Café", fr: "Café", es: "Cafetería" },
  shop: { nb: "Butikk", en: "Shop", de: "Geschäft", nl: "Winkel", fr: "Magasin", es: "Tienda" },
  hike: { nb: "Tur", en: "Hike", de: "Wanderung", nl: "Wandeling", fr: "Randonnée", es: "Ruta" },
  activity: { nb: "Aktivitet", en: "Activity", de: "Aktivität", nl: "Activiteit", fr: "Activité", es: "Actividad" },
  attraction: { nb: "Severdighet", en: "Attraction", de: "Sehenswürdigkeit", nl: "Bezienswaardigheid", fr: "Attraction", es: "Atracción" },
  transport: { nb: "Transport", en: "Transport", de: "Verkehr", nl: "Vervoer", fr: "Transport", es: "Transporte" },
  other: { nb: "Annet", en: "Other", de: "Sonstiges", nl: "Overig", fr: "Autre", es: "Otro" },
} as const satisfies Record<string, Record<GuestLocale, string>>;

export type LocalKind = keyof typeof LOCAL_KINDS;
export const LOCAL_KIND_KEYS = Object.keys(LOCAL_KINDS) as [LocalKind, ...LocalKind[]];

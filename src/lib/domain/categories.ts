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
  guestLabel: { nb: string; en: string };
};

export const CATEGORY_META: Record<KnowledgeCategory, CategoryMeta> = {
  arrival: {
    label: "Ankomst",
    hint: "Veibeskrivelse, nøkler eller kode, parkering og første inntrykk.",
    emptyPrompt: "Hvordan finner gjestene frem, og hvordan kommer de inn?",
    guestLabel: { nb: "Ankomst", en: "Arrival" },
  },
  home: {
    label: "I huset",
    hint: "Oppvarming, badstue, peis, kjøkken, TV og annet utstyr.",
    emptyPrompt: "Hva må gjestene vite for å bruke huset – badstue, peis, varme?",
    guestLabel: { nb: "I huset", en: "Around the house" },
  },
  rules: {
    label: "Husregler",
    hint: "Dyr, røyking, støy, besøk og annet gjestene må respektere.",
    emptyPrompt: "Hvilke regler gjelder under oppholdet?",
    guestLabel: { nb: "Husregler", en: "House rules" },
  },
  departure: {
    label: "Avreise",
    hint: "Hva gjestene skal gjøre før de drar: søppel, oppvask, nøkler.",
    emptyPrompt: "Hva skal gjestene gjøre før de reiser?",
    guestLabel: { nb: "Avreise", en: "Check-out" },
  },
  local: {
    label: "I nærheten",
    hint: "Spisesteder, butikker, turer, aktiviteter og transport.",
    emptyPrompt: "Hva anbefaler du i nærområdet?",
    guestLabel: { nb: "I nærheten", en: "Nearby" },
  },
  safety: {
    label: "Sikkerhet",
    hint: "Nødnumre, brannslukker, førstehjelp og nærmeste legevakt.",
    emptyPrompt: "Hvor er brannslukkeren, og hvem ringer man ved en nødsituasjon?",
    guestLabel: { nb: "Sikkerhet og nødinfo", en: "Safety & emergencies" },
  },
  about: {
    label: "Om stedet",
    hint: "Historie, planløsning, tilgjengelighet og det som gjør stedet spesielt.",
    emptyPrompt: "Hva gjør stedet ditt spesielt?",
    guestLabel: { nb: "Om stedet", en: "About the place" },
  },
  operations: {
    label: "Drift",
    hint: "Vasking, vedlikehold, leverandører og påfyll. Vises aldri for gjester.",
    emptyPrompt: "Notater til deg selv og de som hjelper deg – helt privat.",
    guestLabel: { nb: "", en: "" },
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
  restaurant: { nb: "Spisested", en: "Restaurant" },
  cafe: { nb: "Kafé", en: "Café" },
  shop: { nb: "Butikk", en: "Shop" },
  hike: { nb: "Tur", en: "Hike" },
  activity: { nb: "Aktivitet", en: "Activity" },
  attraction: { nb: "Severdighet", en: "Attraction" },
  transport: { nb: "Transport", en: "Transport" },
  other: { nb: "Annet", en: "Other" },
} as const;

export type LocalKind = keyof typeof LOCAL_KINDS;
export const LOCAL_KIND_KEYS = Object.keys(LOCAL_KINDS) as [LocalKind, ...LocalKind[]];

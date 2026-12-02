import { displayItem, type GuestGuide } from "@/lib/domain/guide";
import type { GuestLocale } from "@/lib/i18n/guest-locale";
import { type Concept, CONCEPT_CATEGORIES, conceptsOf } from "./concepts";
import { normalize, tokenize } from "./text";

/**
 * Built-in guide assistant. Answers guest questions by searching the
 * property's *published, guest-visible* guide — the only data it is given —
 * and replying with the host's own words. No external AI service is
 * involved, so it is free, instant and cannot invent facts.
 */

export type AssistantStatus = "answered" | "unknown" | "refused";
export type AssistantResult = { status: AssistantStatus; answer: string; sourceIds: string[] };

const MIN_SCORE = 2.5;
const MAX_BODY_CHARS = 700;

const T = {
  nb: {
    wifi: (n: string, p: string | null) => (p ? `Wi-Fi: ${n}\nPassord: ${p}` : `Wi-Fi-nettverket heter ${n}.`),
    checkIn: (t: string) => `Innsjekk er fra kl. ${t}.`,
    checkOut: (t: string) => `Utsjekk er innen kl. ${t}.`,
    contact: (name: string | null, phone: string | null, email: string | null) =>
      [`Du kan kontakte ${name ?? "verten"}`, phone && `på telefon ${phone}`, email && `${phone ? "eller " : "på "}e-post ${email}`]
        .filter(Boolean)
        .join(" ") + ".",
    address: (a: string) => `Adressen er ${a}.`,
    emergency: "Ved nødsituasjon: ring 110 (brann), 112 (politi) eller 113 (ambulanse).",
    unknown: "Det finner jeg ikke i guiden.",
    unknownContact: (name: string | null) => ` Spør gjerne ${name ?? "verten"} direkte.`,
    smalltalk: "Bare spør om noe om oppholdet – for eksempel Wi-Fi, innsjekk, parkering eller badstuen.",
  },
  en: {
    wifi: (n: string, p: string | null) => (p ? `Wi-Fi: ${n}\nPassword: ${p}` : `The Wi-Fi network is ${n}.`),
    checkIn: (t: string) => `Check-in is from ${t}.`,
    checkOut: (t: string) => `Check-out is by ${t}.`,
    contact: (name: string | null, phone: string | null, email: string | null) =>
      [`You can reach ${name ?? "your host"}`, phone && `by phone on ${phone}`, email && `${phone ? "or " : "by "}email at ${email}`]
        .filter(Boolean)
        .join(" ") + ".",
    address: (a: string) => `The address is ${a}.`,
    emergency: "In an emergency, call 110 (fire), 112 (police) or 113 (ambulance).",
    unknown: "I can't find that in the guide.",
    unknownContact: (name: string | null) => ` Feel free to ask ${name ?? "your host"} directly.`,
    smalltalk: "Just ask me anything about your stay – for example Wi-Fi, check-in, parking or the sauna.",
  },
} as const;

const SMALLTALK = new Set(
  normalize("hei hallo heisann hi hello hey takk tusen thanks thank you ok okay flott great bra fint god morgen kveld").split(" "),
);

type IndexedItem = {
  id: string;
  title: string;
  body: string;
  category: GuestGuide["items"][number]["category"];
  titleTokens: Set<string>;
  bodyTokens: Map<string, number>;
  titleConcepts: Set<Concept>;
  bodyConcepts: Set<Concept>;
  length: number;
};

/**
 * Indexes each item in both its original language and its translation, so a
 * question in either language finds it; `title`/`body` hold the version the
 * guest should read.
 */
function indexGuide(guide: GuestGuide, locale: GuestLocale): { items: IndexedItem[]; df: Map<string, number> } {
  const df = new Map<string, number>();
  const items = guide.items.map((item) => {
    const shown = displayItem(item, locale, guide.property.contentLanguage);
    const translation = item.translation;
    const titleTokenList = tokenize(`${item.title} ${translation?.title ?? ""}`);
    const detailsText = Object.values(item.details ?? {})
      .filter((v) => typeof v === "string")
      .join(" ");
    const bodyTokenList = tokenize(`${item.body} ${translation?.body ?? ""} ${detailsText}`);
    const bodyTokens = new Map<string, number>();
    for (const t of bodyTokenList) bodyTokens.set(t, (bodyTokens.get(t) ?? 0) + 1);
    for (const t of new Set([...titleTokenList, ...bodyTokenList])) df.set(t, (df.get(t) ?? 0) + 1);
    return {
      id: item.id,
      title: shown.title,
      body: shown.body,
      category: item.category,
      titleTokens: new Set(titleTokenList),
      bodyTokens,
      titleConcepts: conceptsOf(titleTokenList),
      bodyConcepts: conceptsOf(bodyTokenList),
      // Length of what the guest reads — indexing both languages must not
      // make an item look twice as long.
      length: tokenize(shown.body).length,
    };
  });
  return { items, df };
}

function prefixMatch(token: string, candidates: Iterable<string>): boolean {
  if (token.length < 4) return false;
  for (const c of candidates) {
    if (c.length >= 4 && c !== token && (c.startsWith(token) || token.startsWith(c))) return true;
  }
  return false;
}

function scoreItem(item: IndexedItem, queryTokens: string[], queryConcepts: Set<Concept>, df: Map<string, number>, n: number) {
  let score = 0;
  for (const token of queryTokens) {
    const idf = Math.log(1 + n / (df.get(token) ?? 0.5));
    if (item.titleTokens.has(token)) score += 3 * idf;
    else if (prefixMatch(token, item.titleTokens)) score += 1.8 * idf;
    const tf = item.bodyTokens.get(token);
    if (tf) score += Math.min(tf, 3) * idf * 0.8;
    else if (prefixMatch(token, item.bodyTokens.keys())) score += 0.5 * idf;
  }
  for (const concept of queryConcepts) {
    if (item.titleConcepts.has(concept)) score += 4;
    else if (item.bodyConcepts.has(concept)) score += 2;
    if (CONCEPT_CATEGORIES.get(concept)?.includes(item.category)) score += 0.75;
  }
  // Mild length normalisation so long items don't win on volume alone.
  return score / (1 + Math.log(1 + item.length / 80));
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const boundary = Math.max(cut.lastIndexOf("\n"), cut.lastIndexOf(". "));
  return `${cut.slice(0, boundary > max * 0.5 ? boundary + 1 : max).trimEnd()}…`;
}

export function answerFromGuide(guide: GuestGuide, question: string, locale: GuestLocale): AssistantResult {
  const t = T[locale];
  const p = guide.property;
  const queryTokens = tokenize(question);
  const normalized = normalize(question).split(" ").filter(Boolean);

  if (normalized.length > 0 && normalized.every((w) => SMALLTALK.has(w))) {
    return { status: "refused", answer: t.smalltalk, sourceIds: [] };
  }

  const concepts = conceptsOf(queryTokens);
  const facts: string[] = [];
  if (concepts.has("emergency")) facts.push(t.emergency);
  if (concepts.has("wifi") && p.wifiNetwork) facts.push(t.wifi(p.wifiNetwork, p.wifiPassword));
  if (concepts.has("checkin") && p.checkInTime) facts.push(t.checkIn(p.checkInTime));
  if (concepts.has("checkout") && p.checkOutTime) facts.push(t.checkOut(p.checkOutTime));
  if (concepts.has("contact") && (p.hostPhone || p.hostEmail)) facts.push(t.contact(p.hostName, p.hostPhone, p.hostEmail));
  if (concepts.has("address") && p.address) facts.push(t.address(p.address));

  const { items, df } = indexGuide(guide, locale);
  const ranked = items
    .map((item) => ({ item, score: scoreItem(item, queryTokens, concepts, df, items.length) }))
    .filter((r) => r.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score);

  const top = ranked[0];
  // A second item is worth pointing to only when it is nearly as relevant.
  const runnerUp = ranked[1] && ranked[1].score >= top.score * 0.75 ? ranked[1] : undefined;

  if (!top && facts.length === 0) {
    const reachable = Boolean(p.hostPhone || p.hostEmail);
    return {
      status: "unknown",
      answer: t.unknown + (reachable ? t.unknownContact(p.hostName) : ""),
      sourceIds: [],
    };
  }

  const parts = [...facts];
  if (top) {
    const body = top.item.body.trim();
    parts.push(body ? `${top.item.title}\n${clip(body, MAX_BODY_CHARS)}` : top.item.title);
  }
  return {
    status: "answered",
    answer: parts.join("\n\n"),
    sourceIds: [top, runnerUp].filter(Boolean).map((r) => r!.item.id),
  };
}

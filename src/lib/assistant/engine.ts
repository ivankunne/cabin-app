import { displayItem, type GuestGuide } from "@/lib/domain/guide";
import type { GuestLocale } from "@/lib/i18n/guest-locale";
import { type Concept, CONCEPT_CATEGORIES, conceptsOf } from "./concepts";
import { normalize, tokenize } from "./text";

/**
 * Built-in guide assistant. Answers guest questions by searching the
 * property's *published, guest-visible* guide — the only data it is given —
 * and replying with the host's own words (or their stored translation). No
 * external AI service is involved, so it is free, instant, works offline in
 * the browser, and cannot invent facts.
 */

export type AssistantStatus = "answered" | "unknown" | "refused";
export type AssistantResult = {
  status: AssistantStatus;
  answer: string;
  sourceIds: string[];
  /** True when only the relevant lines of the source entry were returned. */
  partial?: boolean;
};

const MIN_SCORE = 2.5;
const MAX_BODY_CHARS = 700;

type Templates = {
  wifi: (network: string, password: string | null) => string;
  checkIn: (time: string) => string;
  checkOut: (time: string) => string;
  contact: (name: string | null, phone: string | null, email: string | null) => string;
  address: (address: string) => string;
  emergency: string;
  unknown: string;
  unknownContact: (name: string | null) => string;
  smalltalk: string;
};

const contactLine = (intro: string, viaPhone: (p: string) => string, viaEmail: (e: string, also: boolean) => string) =>
  (phone: string | null, email: string | null) =>
    [intro, phone && viaPhone(phone), email && viaEmail(email, Boolean(phone))].filter(Boolean).join(" ") + ".";

const T: Record<GuestLocale, Templates> = {
  nb: {
    wifi: (n, p) => (p ? `Wi-Fi: ${n}\nPassord: ${p}` : `Wi-Fi-nettverket heter ${n}.`),
    checkIn: (t) => `Innsjekk er fra kl. ${t}.`,
    checkOut: (t) => `Utsjekk er innen kl. ${t}.`,
    contact: (name, phone, email) =>
      contactLine(`Du kan kontakte ${name ?? "verten"}`, (p) => `på telefon ${p}`, (e, also) => `${also ? "eller " : "på "}e-post ${e}`)(phone, email),
    address: (a) => `Adressen er ${a}.`,
    emergency: "Ved nødsituasjon: ring 110 (brann), 112 (politi) eller 113 (ambulanse).",
    unknown: "Det finner jeg ikke i guiden.",
    unknownContact: (name) => ` Spør gjerne ${name ?? "verten"} direkte.`,
    smalltalk: "Bare spør om noe om oppholdet – for eksempel Wi-Fi, innsjekk, parkering eller badstuen.",
  },
  en: {
    wifi: (n, p) => (p ? `Wi-Fi: ${n}\nPassword: ${p}` : `The Wi-Fi network is ${n}.`),
    checkIn: (t) => `Check-in is from ${t}.`,
    checkOut: (t) => `Check-out is by ${t}.`,
    contact: (name, phone, email) =>
      contactLine(`You can reach ${name ?? "your host"}`, (p) => `by phone on ${p}`, (e, also) => `${also ? "or " : "by "}email at ${e}`)(phone, email),
    address: (a) => `The address is ${a}.`,
    emergency: "In an emergency, call 110 (fire), 112 (police) or 113 (ambulance).",
    unknown: "I can't find that in the guide.",
    unknownContact: (name) => ` Feel free to ask ${name ?? "your host"} directly.`,
    smalltalk: "Just ask me anything about your stay – for example Wi-Fi, check-in, parking or the sauna.",
  },
  de: {
    wifi: (n, p) => (p ? `WLAN: ${n}\nPasswort: ${p}` : `Das WLAN heißt ${n}.`),
    checkIn: (t) => `Check-in ist ab ${t} Uhr.`,
    checkOut: (t) => `Check-out ist bis ${t} Uhr.`,
    contact: (name, phone, email) =>
      contactLine(`Sie erreichen ${name ?? "Ihren Gastgeber"}`, (p) => `telefonisch unter ${p}`, (e, also) => `${also ? "oder " : ""}per E-Mail an ${e}`)(phone, email),
    address: (a) => `Die Adresse lautet ${a}.`,
    emergency: "Im Notfall: 110 (Feuer), 112 (Polizei) oder 113 (Rettungsdienst) anrufen.",
    unknown: "Das finde ich nicht im Guide.",
    unknownContact: (name) => ` Fragen Sie gern direkt ${name ?? "Ihren Gastgeber"}.`,
    smalltalk: "Fragen Sie mich einfach etwas zum Aufenthalt – zum Beispiel WLAN, Check-in, Parken oder Sauna.",
  },
  nl: {
    wifi: (n, p) => (p ? `Wifi: ${n}\nWachtwoord: ${p}` : `Het wifinetwerk heet ${n}.`),
    checkIn: (t) => `Inchecken kan vanaf ${t}.`,
    checkOut: (t) => `Uitchecken uiterlijk om ${t}.`,
    contact: (name, phone, email) =>
      contactLine(`Je kunt ${name ?? "de host"} bereiken`, (p) => `telefonisch op ${p}`, (e, also) => `${also ? "of " : ""}per e-mail via ${e}`)(phone, email),
    address: (a) => `Het adres is ${a}.`,
    emergency: "Bij nood: bel 110 (brand), 112 (politie) of 113 (ambulance).",
    unknown: "Dat kan ik niet vinden in de gids.",
    unknownContact: (name) => ` Vraag het gerust direct aan ${name ?? "de host"}.`,
    smalltalk: "Stel gerust een vraag over je verblijf – bijvoorbeeld wifi, inchecken, parkeren of de sauna.",
  },
  fr: {
    wifi: (n, p) => (p ? `Wi-Fi : ${n}\nMot de passe : ${p}` : `Le réseau Wi-Fi s'appelle ${n}.`),
    checkIn: (t) => `L'arrivée est possible à partir de ${t}.`,
    checkOut: (t) => `Le départ se fait avant ${t}.`,
    contact: (name, phone, email) =>
      contactLine(`Vous pouvez joindre ${name ?? "votre hôte"}`, (p) => `par téléphone au ${p}`, (e, also) => `${also ? "ou " : ""}par e-mail à ${e}`)(phone, email),
    address: (a) => `L'adresse est ${a}.`,
    emergency: "En cas d'urgence : appelez le 110 (pompiers), le 112 (police) ou le 113 (ambulance).",
    unknown: "Je ne trouve pas cela dans le guide.",
    unknownContact: (name) => ` N'hésitez pas à demander directement à ${name ?? "votre hôte"}.`,
    smalltalk: "Posez-moi une question sur votre séjour – par exemple le Wi-Fi, l'arrivée, le parking ou le sauna.",
  },
  es: {
    wifi: (n, p) => (p ? `Wifi: ${n}\nContraseña: ${p}` : `La red wifi se llama ${n}.`),
    checkIn: (t) => `La entrada es a partir de las ${t}.`,
    checkOut: (t) => `La salida es antes de las ${t}.`,
    contact: (name, phone, email) =>
      contactLine(`Puedes contactar con ${name ?? "tu anfitrión"}`, (p) => `por teléfono al ${p}`, (e, also) => `${also ? "o " : ""}por correo en ${e}`)(phone, email),
    address: (a) => `La dirección es ${a}.`,
    emergency: "En caso de emergencia, llama al 110 (bomberos), 112 (policía) o 113 (ambulancia).",
    unknown: "No encuentro eso en la guía.",
    unknownContact: (name) => ` Puedes preguntar directamente a ${name ?? "tu anfitrión"}.`,
    smalltalk: "Pregúntame lo que quieras sobre tu estancia: wifi, entrada, aparcamiento o la sauna.",
  },
};

const SMALLTALK = new Set(
  normalize(
    `hei hallo heisann hi hello hey takk tusen thanks thank you ok okay flott great bra fint god morgen kveld
     danke dank guten tag merci bonjour salut gracias hola buenos dias bedankt goedemorgen`,
  ).split(" "),
);

type IndexedItem = {
  id: string;
  title: string;
  body: string;
  category: GuestGuide["items"][number]["category"];
  aliases: string[];
  titleTokens: Set<string>;
  bodyTokens: Map<string, number>;
  titleConcepts: Set<Concept>;
  bodyConcepts: Set<Concept>;
  length: number;
};

/**
 * Indexes each item in its original language, its translation and the guest
 * phrasings the host linked to it, so a question in any of them finds it;
 * `title`/`body` hold the version the guest should read.
 */
function indexGuide(guide: GuestGuide, locale: GuestLocale): { items: IndexedItem[]; df: Map<string, number> } {
  const df = new Map<string, number>();
  const items = guide.items.map((item) => {
    const shown = displayItem(item, locale, guide.property.contentLanguage);
    const translation = item.translation;
    const aliases = item.aliases ?? [];
    const titleTokenList = tokenize(`${item.title} ${translation?.title ?? ""} ${aliases.join(" ")}`);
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
      aliases: aliases.map((a) => normalize(a)),
      titleTokens: new Set(titleTokenList),
      bodyTokens,
      titleConcepts: conceptsOf(titleTokenList),
      bodyConcepts: conceptsOf(bodyTokenList),
      // Length of what the guest reads — indexing several languages must not
      // make an item look longer than it is.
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

function scoreItem(
  item: IndexedItem,
  question: string,
  queryTokens: string[],
  queryConcepts: Set<Concept>,
  df: Map<string, number>,
  n: number,
) {
  // A phrasing the host explicitly linked to this item is the strongest signal.
  if (item.aliases.includes(question)) return 100;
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
    else if (item.bodyConcepts.has(concept)) score += 2.5;
    if (CONCEPT_CATEGORIES.get(concept)?.includes(item.category)) score += 0.75;
  }
  return score / (1 + Math.log(1 + item.length / 80));
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const boundary = Math.max(cut.lastIndexOf("\n"), cut.lastIndexOf(". "));
  return `${cut.slice(0, boundary > max * 0.5 ? boundary + 1 : max).trimEnd()}…`;
}

/**
 * Picks the lines of an entry that actually answer the question — "where do
 * we put the rubbish?" gets the rubbish line, not the whole check-out list.
 * Numbered steps are kept together; short entries (< 120 chars) are returned whole.
 */
export function relevantPart(body: string, queryTokens: string[], queryConcepts: Set<Concept>): string | null {
  // Short entries are already to the point.
  if (body.length < 120) return null;
  const lines = body.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.some((l) => /^\d+[.)]\s/.test(l))) return null;
  const segments =
    lines.length >= 2 ? lines : (body.match(/[^.!?\n]+[.!?]?/g) ?? []).map((s) => s.trim()).filter(Boolean);
  if (segments.length < 2) return null;

  const scores = segments.map((segment) => {
    const tokens = tokenize(segment);
    let score = 0;
    for (const t of queryTokens) if (tokens.includes(t) || prefixMatch(t, tokens)) score += 1;
    for (const c of conceptsOf(tokens)) if (queryConcepts.has(c)) score += 1.5;
    return score;
  });
  const best = Math.max(...scores);
  if (best <= 0) return null;
  const picked = segments.filter((_, i) => scores[i] >= best * 0.75).slice(0, 2);
  if (picked.length >= segments.length) return null;
  return picked.join("\n");
}

export function answerFromGuide(guide: GuestGuide, question: string, locale: GuestLocale): AssistantResult {
  const t = T[locale];
  const p = guide.property;
  const queryTokens = tokenize(question);
  const normalizedQuestion = normalize(question);
  const words = normalizedQuestion.split(" ").filter(Boolean);

  if (words.length > 0 && words.every((w) => SMALLTALK.has(w))) {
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
    .map((item) => ({ item, score: scoreItem(item, normalizedQuestion, queryTokens, concepts, df, items.length) }))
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
  let partial = false;
  if (top) {
    const body = top.item.body.trim();
    const part = body && top.score < 100 ? relevantPart(body, queryTokens, concepts) : null;
    partial = part !== null;
    const shown = part ?? (body ? clip(body, MAX_BODY_CHARS) : "");
    parts.push(shown ? `${top.item.title}\n${shown}` : top.item.title);
  }

  return {
    status: "answered",
    answer: parts.join("\n\n"),
    sourceIds: [top, runnerUp].filter(Boolean).map((r) => r!.item.id),
    partial,
  };
}

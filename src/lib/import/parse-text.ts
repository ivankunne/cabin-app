import { type Concept, CONCEPT_CATEGORIES, conceptsOf } from "@/lib/assistant/concepts";
import { tokenize } from "@/lib/assistant/text";
import type { KnowledgeCategory } from "@/lib/domain/categories";

/**
 * Built-in importer: turns pasted text (welcome letters, house manuals,
 * notes) into draft guide entries for the host to review. Rule-based and
 * predictable — it splits, names and sorts; it never rewrites or invents.
 */

export type ImportedFacts = {
  wifiNetwork: string | null;
  wifiPassword: string | null;
  checkInTime: string | null;
  checkOutTime: string | null;
  hostPhone: string | null;
  hostEmail: string | null;
  maxGuests: number | null;
  address: string | null;
};

export type ImportedItem = {
  category: KnowledgeCategory;
  title: string;
  body: string;
  visibility: "guest" | "private";
  sourceExcerpt: string;
};

const MAX_ITEMS = 60;

/** Names for entries without a heading, by the topic they are about. */
const TOPIC_TITLES: Partial<Record<Concept, string>> = {
  access: "Nøkler og inngang",
  parking: "Parkering",
  directions: "Veibeskrivelse",
  sauna: "Badstue",
  fireplace: "Peis",
  heating: "Oppvarming",
  hottub: "Boblebad",
  kitchen: "Kjøkken",
  laundry: "Klesvask",
  tv: "TV og underholdning",
  water: "Vann og bad",
  bedding: "Sengetøy og håndklær",
  trash: "Søppel og kildesortering",
  pets: "Dyr",
  smoking: "Røyking",
  noise: "Ro og støy",
  rules: "Husregler",
  food: "Spisesteder",
  shop: "Butikker",
  outdoors: "Turer",
  activity: "Aktiviteter",
  transport: "Transport",
  emergency: "Sikkerhet og nødinfo",
  checkout: "Før dere drar",
  checkin: "Ankomst",
};

const OPERATIONS_WORDS = new Set(
  tokenize(
    "vaskehjelp vaskebyra rengjoring renhold vasking cleaner cleaners cleaning vedlikehold maintenance leverandor leverandorer supplier rorlegger elektriker pafyll restock vaktmester internt privat notat",
  ),
);

const GREETING = /^(velkommen|welcome|hei|hallo|hilsen|mvh|med vennlig hilsen|vennlig hilsen|beste hilsen|regards|best regards|kind regards|takk|thank)/i;

// ─── Facts ────────────────────────────────────────────────────────────────

function time(h: string, m?: string): string | null {
  const hour = Number(h);
  const minute = m ? Number(m) : 0;
  if (hour > 23 || minute > 59) return null;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function afterColon(line: string): string | null {
  const match = line.match(/[:=]\s*(.+)$/);
  const value = match?.[1]?.trim().replace(/[.;,]$/, "");
  return value && value.length >= 2 && value.length <= 64 ? value : null;
}

export function extractFacts(text: string): ImportedFacts {
  const facts: ImportedFacts = {
    wifiNetwork: null,
    wifiPassword: null,
    checkInTime: null,
    checkOutTime: null,
    hostPhone: null,
    hostEmail: null,
    maxGuests: null,
    address: null,
  };

  for (const line of text.split("\n")) {
    const lower = line.toLowerCase();
    if (/passord|password|\bpw\b|kode til (?:wifi|nett)/.test(lower) && /wi-?fi|nett|network|passord|password/.test(lower)) {
      facts.wifiPassword ??= afterColon(line);
    } else if (/wi-?fi|nettverk|network|ssid/.test(lower)) {
      facts.wifiNetwork ??= afterColon(line);
    }
    if (/adresse|address/.test(lower)) facts.address ??= afterColon(line);
    if (!facts.hostPhone && (/tlf|telefon|ring|mobil|phone|call|kontakt|\+47/.test(lower))) {
      const phone = line.match(/(\+\d{2}\s?\d[\d\s]{6,12}\d|\b\d{3}\s?\d{2}\s?\d{3}\b|\b\d{2}\s\d{2}\s\d{2}\s\d{2}\b)/);
      if (phone) facts.hostPhone = phone[1].replace(/\s+/g, " ").trim();
    }
  }

  const checkIn = text.match(/(?:innsjekk|check-?in|ankomst)[^\n\d]{0,25}(\d{1,2})(?:[:.](\d{2}))?/i);
  if (checkIn) facts.checkInTime = time(checkIn[1], checkIn[2]);
  const checkOut = text.match(/(?:utsjekk|check-?out|avreise|utflytting)[^\n\d]{0,25}(\d{1,2})(?:[:.](\d{2}))?/i);
  if (checkOut) facts.checkOutTime = time(checkOut[1], checkOut[2]);

  facts.hostEmail = text.match(/[\w.+-]+@[\w-]+\.[\w.-]*[a-z]/i)?.[0] ?? null;

  const guests = text.match(/(\d{1,2})\s*(?:gjester|personer|sengeplasser|guests|people|persons)/i);
  if (guests && Number(guests[1]) > 0) facts.maxGuests = Number(guests[1]);

  return facts;
}

// ─── Sections ─────────────────────────────────────────────────────────────

type Section = { heading: string | null; lines: string[] };
type Heading = { text: string; strong: boolean };

/**
 * Markdown headings ("# Peis") are strong: they group everything until the
 * next heading. "Peis:" lines and short title-like lines are weak: they name
 * just the paragraph that follows, so a later, unrelated paragraph is never
 * swallowed (e.g. into a private note).
 */
function headingOf(line: string, next: string | undefined): Heading | null {
  const md = line.match(/^#{1,6}\s+(.+)$/);
  if (md) return { text: md[1].trim(), strong: true };
  if (/^[-•*]\s|^\d+[.)]\s/.test(line)) return null;
  const colon = line.match(/^([^:]{2,50}):$/);
  if (colon) return { text: colon[1].trim(), strong: false };
  const looksLikeTitle =
    line.length <= 50 &&
    !line.includes(":") &&
    !/[.!?,;]$/.test(line) &&
    line.split(/\s+/).length <= 6 &&
    /^[A-ZÆØÅ0-9]/.test(line) &&
    next !== undefined &&
    next.trim() !== "";
  return looksLikeTitle ? { text: line.trim(), strong: false } : null;
}

function splitSections(text: string): Section[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n").map((l) => l.trim());
  const sections: Section[] = [];
  let current: Section | null = null;
  let strong = false;

  lines.forEach((line, index) => {
    if (!line) {
      // A blank line ends the entry, unless we're under a strong heading.
      if (current && strong) current.lines.push("");
      else current = null;
      return;
    }
    const heading = headingOf(line, lines[index + 1]);
    if (heading) {
      current = { heading: heading.text, lines: [] };
      strong = heading.strong;
      sections.push(current);
      return;
    }
    if (!current) {
      current = { heading: null, lines: [] };
      strong = false;
      sections.push(current);
    }
    current.lines.push(line);
  });

  return sections
    .map((s) => ({ ...s, lines: trimBlank(s.lines) }))
    .filter((s) => s.lines.length > 0);
}

function trimBlank(lines: string[]): string[] {
  const out = [...lines];
  while (out[0] === "") out.shift();
  while (out.at(-1) === "") out.pop();
  return out.filter((line, i) => !(line === "" && out[i - 1] === ""));
}

function topConcept(concepts: Set<Concept>, titleConcepts: Set<Concept>): Concept | null {
  for (const c of titleConcepts) if (TOPIC_TITLES[c]) return c;
  for (const c of concepts) if (TOPIC_TITLES[c]) return c;
  return null;
}

function categorize(titleTokens: string[], bodyTokens: string[]): { category: KnowledgeCategory; concepts: Set<Concept> } {
  const opsHits = [...titleTokens, ...bodyTokens].filter((t) => OPERATIONS_WORDS.has(t)).length;
  const titleConcepts = conceptsOf(titleTokens);
  const concepts = new Set([...titleConcepts, ...conceptsOf(bodyTokens)]);
  if (opsHits >= 1 && titleTokens.some((t) => OPERATIONS_WORDS.has(t))) return { category: "operations", concepts };
  if (opsHits >= 2) return { category: "operations", concepts };

  const votes = new Map<KnowledgeCategory, number>();
  for (const c of concepts) {
    const weight = titleConcepts.has(c) ? 3 : 1;
    for (const category of CONCEPT_CATEGORIES.get(c) ?? []) {
      votes.set(category, (votes.get(category) ?? 0) + weight);
    }
  }
  const best = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  return { category: best?.[0] ?? "home", concepts };
}

function fallbackTitle(body: string): string {
  const firstSentence = body.split(/(?<=[.!?])\s|\n/)[0] ?? body;
  const words = firstSentence.replace(/^[-•*]\s*/, "").split(/\s+/).slice(0, 6).join(" ");
  return words.replace(/[.,;:!?]+$/, "");
}

/** Lines that only restate facts we extract separately (Wi-Fi, times, contact). */
const FACT_LINE =
  /wi-?fi|passord|password|nettverk|network|innsjekk|utsjekk|check-?(in|out)|\+\d{2}\s?\d|[\w.+-]+@[\w-]+\.[a-z]/i;

function isFactOnly(body: string): boolean {
  const meaningful = body.split("\n").filter((l) => l.trim() && !FACT_LINE.test(l));
  return meaningful.length === 0;
}

export function parseGuideText(text: string): { items: ImportedItem[]; facts: ImportedFacts } {
  const facts = extractFacts(text);
  const items: ImportedItem[] = [];

  for (const section of splitSections(text)) {
    const body = section.lines.join("\n").trim();
    if (!body || isFactOnly(body)) continue;
    const titleTokens = section.heading ? tokenize(section.heading) : [];
    const bodyTokens = tokenize(body);
    const { category, concepts } = categorize(titleTokens, bodyTokens);

    // Skip greetings and sign-offs ("Velkommen!", "Hilsen Kari").
    if (!section.heading && body.length < 80 && GREETING.test(body)) continue;
    if (!section.heading && concepts.size === 0 && body.length < 60) continue;

    const topic = topConcept(concepts, conceptsOf(titleTokens));
    const title = (section.heading ?? (topic ? TOPIC_TITLES[topic]! : fallbackTitle(body))).slice(0, 140);
    items.push({
      category,
      title,
      body: body.slice(0, 8000),
      visibility: category === "operations" ? "private" : "guest",
      sourceExcerpt: (section.heading ? `${section.heading}\n${body}` : body).slice(0, 200),
    });
    if (items.length >= MAX_ITEMS) break;
  }

  return { items, facts };
}

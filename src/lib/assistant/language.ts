/**
 * Guesses the language of a guest's question from common function words, so
 * the assistant can answer in the language the guest actually wrote in —
 * even if the guide page is open in another language. Returns null when the
 * question is too short or ambiguous; callers then keep the page language.
 */
import type { GuestLocale } from "@/lib/i18n/guest-locale";
import { normalize } from "./text";

const WORDS: Record<GuestLocale, string[]> = {
  nb: ["hva", "hvor", "hvordan", "hvem", "hvilken", "hvilke", "når", "er", "det", "jeg", "vi", "kan", "skal", "må", "den", "og", "på", "til", "med", "ikke", "noen", "finnes", "har", "dere", "deg", "meg", "oss", "være", "nærmeste", "hytta", "huset", "eller", "fra", "om", "hei", "takk", "går", "får", "lov"],
  en: ["what", "where", "how", "who", "which", "when", "is", "are", "the", "a", "an", "i", "we", "can", "should", "must", "do", "does", "to", "with", "not", "any", "there", "have", "has", "you", "me", "us", "be", "nearest", "closest", "and", "or", "from", "about", "hi", "hello", "thanks", "allowed", "my", "our", "it", "of", "in"],
  de: ["was", "wo", "wie", "wer", "welche", "welcher", "wann", "ist", "sind", "der", "die", "das", "ich", "wir", "kann", "können", "darf", "dürfen", "muss", "und", "nicht", "gibt", "es", "haben", "hat", "sie", "mich", "uns", "nächste", "oder", "von", "mit", "zum", "zur", "ein", "eine", "hallo", "danke", "wohin"],
  nl: ["wat", "waar", "hoe", "wie", "welke", "wanneer", "is", "zijn", "de", "het", "een", "ik", "wij", "we", "kan", "kunnen", "mag", "moet", "en", "niet", "geen", "er", "hebben", "heeft", "jullie", "mij", "ons", "dichtstbijzijnde", "of", "van", "met", "naar", "hallo", "bedankt", "dank"],
  fr: ["que", "quoi", "où", "comment", "qui", "quel", "quelle", "quand", "est", "sont", "le", "la", "les", "un", "une", "je", "nous", "peut", "peux", "pouvons", "dois", "doit", "et", "ne", "pas", "y", "il", "a", "avez", "vous", "moi", "plus", "proche", "ou", "de", "du", "des", "avec", "pour", "bonjour", "merci", "qu"],
  es: ["qué", "que", "dónde", "donde", "cómo", "como", "quién", "cuál", "cuándo", "es", "son", "el", "la", "los", "las", "un", "una", "yo", "nosotros", "puedo", "podemos", "debo", "hay", "y", "no", "tiene", "tienen", "usted", "me", "nos", "más", "cercano", "cercana", "o", "de", "del", "con", "para", "hola", "gracias", "está"],
};

const INDEX: Record<GuestLocale, Set<string>> = Object.fromEntries(
  Object.entries(WORDS).map(([locale, words]) => [locale, new Set(words.map((w) => normalize(w)))]),
) as Record<GuestLocale, Set<string>>;

/** Letters that only appear in one of our languages decide quickly. */
const MARKERS: [RegExp, GuestLocale][] = [
  [/[æøå]/i, "nb"],
  [/[ß]|\b(ä|ö|ü)/i, "de"],
  [/[¿¡ñ]/i, "es"],
  [/[çœ]|\b(où|qu')/i, "fr"],
];

export function detectQuestionLocale(question: string): GuestLocale | null {
  for (const [pattern, locale] of MARKERS) if (pattern.test(question)) return locale;
  const words = normalize(question).split(" ").filter(Boolean);
  if (words.length < 2) return null;
  const scores = (Object.keys(INDEX) as GuestLocale[])
    .map((locale) => ({ locale, score: words.filter((w) => INDEX[locale].has(w)).length }))
    .sort((a, b) => b.score - a.score);
  const [best, second] = scores;
  // Needs at least two function words and a clear lead over the next language.
  if (best.score < 2 || best.score - second.score < 1) return null;
  return best.locale;
}

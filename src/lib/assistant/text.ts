/**
 * Text normalisation shared by the guide assistant and the text importer.
 * Deliberately simple and predictable: lowercase, Nordic letters
 * transliterated, punctuation removed, light suffix stripping so that
 * "badstuen" ≈ "badstue" and "parkering" ≈ "parkere".
 */

const TRANSLITERATE: Record<string, string> = { æ: "ae", ø: "o", å: "a", ä: "a", ö: "o", ü: "u", ß: "ss" };

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/wi[\s-]?fi/g, "wifi")
    .replace(/check[\s-]?in/g, "checkin")
    .replace(/check[\s-]?out/g, "checkout")
    .replace(/e[\s-]?post/g, "epost")
    .replace(/sjekk(?:e|er|es)?\s+inn\b/g, "innsjekk")
    .replace(/sjekk(?:e|er|es)?\s+ut\b/g, "utsjekk")
    .replace(/[æøåäöüß]/g, (ch) => TRANSLITERATE[ch] ?? ch)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SUFFIXES = ["ene", "ane", "ing", "ers", "et", "en", "er", "ar", "es", "ed", "e", "s", "a"];

export function stem(token: string): string {
  if (token.length < 5) return token;
  for (const suffix of SUFFIXES) {
    if (token.endsWith(suffix) && token.length - suffix.length >= 3) {
      return token.slice(0, -suffix.length);
    }
  }
  return token;
}

const STOPWORDS = new Set(
  normalize(
    `og i jeg det at en et den til er som pa de med han av ikke der sa var meg seg men
     ett har om vi min mitt ha hadde hun na over da ved fra du ut sin dem oss opp man kan
     hans hvor eller hva skal selv sjol her alle vil bli ble blitt kunne inn nar vaere kom
     noen noe ville dere deres kun ja etter ned skulle denne for deg si sine sitt mot a
     meget hvorfor dette disse uten hvordan ingen din ditt blir samme hvilken hvilke sann
     inni mellom var vart hennes hos kva kor finn finne finnes trenger trenge bruke bruker
     the a an and or of to in on at for is are was be it this that with as by from we you
     i me my our your can do does how what where when which who why there here have has
     please tell know need use get any some about
     der die das und ist ein eine einen einem zu mit wie wo was wann wir ich sie im auf fur von
     den dem des bitte konnen gibt sind
     het een van op hoe waar wat wanneer wij we je kunnen zijn
     le la les un une et est du au aux dans pour avec comment ou quand nous vous il peut on est
     el los las una es del con para como donde cuando nosotros yo puedo hay se por`,
  ).split(" "),
);

export function tokenize(text: string): string[] {
  return normalize(text)
    .split(" ")
    .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    .map(stem);
}

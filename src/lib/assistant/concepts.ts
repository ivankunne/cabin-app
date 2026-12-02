import type { KnowledgeCategory } from "@/lib/domain/categories";
import { tokenize } from "./text";

/**
 * Concept groups bridge Norwegian and English and everyday phrasing:
 * "where can we park" and "parkering" both hit `parking`. Each concept may
 * point to the guide sections it usually lives in.
 */
const RAW_CONCEPTS: Record<string, { words: string; categories?: KnowledgeCategory[] }> = {
  wifi: { words: "wifi internett internet nett nettverk network passord password ruter router tradlost wlan" },
  checkin: { words: "innsjekk checkin ankomst ankomme ankommer arrive arrival arriving komme", categories: ["arrival"] },
  checkout: { words: "utsjekk checkout avreise reise dra drar leave leaving departure forlate", categories: ["departure"] },
  access: { words: "nokkel nokler key keys kode code nokkelboks lockbox keybox dor door las lock inngang entrance", categories: ["arrival"] },
  parking: { words: "parkering parkere park parking bil biler car cars garasje garage elbil lader charger", categories: ["arrival"] },
  directions: { words: "veibeskrivelse directions finne frem vei road kjore drive gps", categories: ["arrival"] },
  sauna: { words: "badstue sauna", categories: ["home"] },
  fireplace: { words: "peis fireplace ved firewood fyre fyring vedovn tenne bal", categories: ["home"] },
  heating: { words: "varme heating heat varmepumpe ovn ovner kaldt cold temperatur termostat thermostat gulvvarme", categories: ["home"] },
  hottub: { words: "boblebad jacuzzi hottub stamp badestamp", categories: ["home"] },
  kitchen: { words: "kjokken kitchen oppvask oppvaskmaskin dishwasher komfyr cooker kaffe coffee kaffemaskin kjoleskap fridge", categories: ["home"] },
  laundry: { words: "vaskemaskin washing laundry torketrommel dryer klesvask", categories: ["home"] },
  tv: { words: "tv television fjernsyn netflix chromecast streaming", categories: ["home"] },
  water: { words: "vann water dusj shower varmtvann toalett toilet do", categories: ["home"] },
  bedding: { words: "seng senger bed beds sengetoy linen sheets handkle handklaer towel towels dyne pute", categories: ["home"] },
  trash: { words: "soppel avfall garbage trash rubbish kildesortering recycling container bin pant", categories: ["departure"] },
  pets: { words: "hund hunder dog dogs katt cat dyr pet pets kjaeledyr", categories: ["rules"] },
  smoking: { words: "royk royking smoke smoking", categories: ["rules"] },
  noise: { words: "stoy noise quiet stille ro party fest musikk music", categories: ["rules"] },
  rules: { words: "regel regler rule rules lov allowed tillatt forbudt", categories: ["rules"] },
  food: { words: "restaurant restauranter spise eat food mat kafe cafe middag dinner lunsj lunch frokost breakfast", categories: ["local"] },
  shop: { words: "butikk butikker shop shops store supermarket matbutikk grocery groceries polet vinmonopol", categories: ["local"] },
  outdoors: { words: "tur turer hike hiking walk ga fjell mountain sti trail ski skiing langrenn alpint", categories: ["local"] },
  activity: { words: "aktivitet aktiviteter activity activities attraksjon attraction severdighet sightseeing bade swim fiske fishing", categories: ["local"] },
  transport: { words: "buss bus tog train taxi transport flyplass airport", categories: ["local"] },
  emergency: { words: "nod emergency brann brenner brenn fire ambulanse ambulance politi police lege doctor legevakt skadet injured hjelp help forstehjelp brannslukker extinguisher", categories: ["safety"] },
  contact: { words: "kontakt contact ring call telefon phone nummer number vert host eier owner epost email mail" },
  address: { words: "adresse address beliggenhet location ligger" },
  children: { words: "baby barneseng cot barnestol highchair barn kids children" },
};

export type Concept = keyof typeof RAW_CONCEPTS;

const STEM_TO_CONCEPTS = new Map<string, Set<Concept>>();
export const CONCEPT_CATEGORIES = new Map<Concept, KnowledgeCategory[]>();

for (const [concept, { words, categories }] of Object.entries(RAW_CONCEPTS) as [
  Concept,
  { words: string; categories?: KnowledgeCategory[] },
][]) {
  for (const token of tokenize(words)) {
    const set = STEM_TO_CONCEPTS.get(token) ?? new Set();
    set.add(concept);
    STEM_TO_CONCEPTS.set(token, set);
  }
  if (categories) CONCEPT_CATEGORIES.set(concept, categories);
}

const CONCEPT_STEMS = [...STEM_TO_CONCEPTS.keys()];

/** Concepts present in already-tokenised text. Handles compounds ("badstuebryter"). */
export function conceptsOf(tokens: string[]): Set<Concept> {
  const found = new Set<Concept>();
  for (const token of tokens) {
    // The stemmer may have removed a final -e/-a ("cafes" → "caf"), so also
    // try the stem with those letters restored.
    const direct = [token, `${token}e`, `${token}a`].flatMap((v) => [...(STEM_TO_CONCEPTS.get(v) ?? [])]);
    if (direct.length) {
      for (const c of direct) found.add(c);
      continue;
    }
    if (token.length < 6) continue;
    // Compound words: a known stem (≥4 chars) at the start or end of the token.
    for (const s of CONCEPT_STEMS) {
      if ((s.length >= 4 && token.startsWith(s)) || (s.length >= 5 && token.endsWith(s))) {
        for (const c of STEM_TO_CONCEPTS.get(s)!) found.add(c);
      }
    }
  }
  return found;
}

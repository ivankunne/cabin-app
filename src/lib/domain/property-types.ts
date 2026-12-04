import type { KnowledgeCategory } from "./categories";

export const PROPERTY_TYPES = ["cabin", "sea_house", "apartment", "house", "other"] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  cabin: "Hytte på fjellet eller i skogen",
  sea_house: "Sjøhus eller hytte ved sjøen",
  apartment: "Leilighet",
  house: "Hus",
  other: "Annet",
};

export type StarterTopic = {
  category: KnowledgeCategory;
  title: string;
  /** Shown as the placeholder in the editor: what a guest needs to know. */
  hint: string;
  /** If an existing entry's title contains one of these, the topic counts as covered. */
  match: string[];
};

const COMMON: StarterTopic[] = [
  { category: "arrival", title: "Nøkler og innsjekk", hint: "Hvor er nøkkelen eller nøkkelboksen, og hvordan kommer gjestene inn?", match: ["nøkkel", "innsjekk", "kode", "dør"] },
  { category: "arrival", title: "Parkering", hint: "Hvor kan gjestene parkere, og koster det noe?", match: ["parker"] },
  { category: "home", title: "Oppvarming", hint: "Hvordan skrus varmen opp og ned? Varmekabler, varmepumpe, ovner?", match: ["varme", "oppvarming", "varmepumpe"] },
  { category: "home", title: "Søppel og kildesortering", hint: "Hvor kastes søppelet, og hvordan sorteres det?", match: ["søppel", "avfall", "kildesort"] },
  { category: "rules", title: "Husregler", hint: "Dyr, røyking, fest, stille timer – det gjestene må respektere.", match: ["husregl", "regler", "røyk", "dyr"] },
  { category: "departure", title: "Før dere reiser", hint: "Sjekkliste: oppvask, søppel, sengetøy, vinduer, nøkler.", match: ["avreise", "utsjekk", "før dere reiser", "reiser"] },
  { category: "safety", title: "Brann og nødutgang", hint: "Hvor er brannslukker, brannteppe og nødutgang?", match: ["brann", "nød"] },
  { category: "safety", title: "Nærmeste legevakt", hint: "Adresse og telefon til legevakt, og nødnumrene 110, 112, 113.", match: ["legevakt", "lege", "113"] },
  { category: "local", title: "Nærmeste matbutikk", hint: "Hvilken butikk, hvor langt unna, og når er den åpen?", match: ["butikk", "matbutikk", "kiwi", "rema", "coop", "meny", "joker", "spar"] },
];

const BY_TYPE: Record<PropertyType, StarterTopic[]> = {
  cabin: [
    { category: "arrival", title: "Vei og brøyting", hint: "Er veien brøytet om vinteren? Trengs det kjetting eller firehjulstrekk?", match: ["vei", "brøyt", "kjetting"] },
    { category: "home", title: "Peis og ved", hint: "Hvordan fyrer man i peisen, og hvor er veden og opptenningen?", match: ["peis", "ved", "ovn", "fyr"] },
    { category: "home", title: "Vann og frost", hint: "Hvor er hovedkranen? Må vannet tappes ned når dere reiser om vinteren?", match: ["vann", "frost", "hovedkran"] },
    { category: "home", title: "Badstue", hint: "Hvordan skrus badstuen på, og hvor lang tid tar den å bli varm?", match: ["badstu", "sauna"] },
    { category: "local", title: "Turer og løyper", hint: "Favorittturene fra døra – sommer og vinter.", match: ["tur", "løype", "ski"] },
    { category: "departure", title: "Stenge hytta", hint: "Strøm, vann, varme, vinduer og dører før dere drar.", match: ["stenge", "steng"] },
  ],
  sea_house: [
    { category: "home", title: "Båt og brygge", hint: "Kan gjestene bruke båten? Regler for brygge, fortøying og redningsvester.", match: ["båt", "brygge", "kajakk"] },
    { category: "safety", title: "Redningsvester og bading", hint: "Hvor er redningsvestene? Trygge badeplasser og strøm i vannet.", match: ["redningsvest", "bad", "vest"] },
    { category: "local", title: "Fiske", hint: "Hvor er det fint å fiske, og hvilke regler gjelder?", match: ["fisk"] },
    { category: "home", title: "Uteområdet", hint: "Grill, hagemøbler og hva som gjelder for bål.", match: ["grill", "uteområd", "terrasse", "bål"] },
  ],
  apartment: [
    { category: "arrival", title: "Inngang og heis", hint: "Portkode, hvilken oppgang og etasje, og hvor er heisen?", match: ["port", "heis", "inngang", "oppgang"] },
    { category: "rules", title: "Naboer og stille timer", hint: "Når skal det være stille, og hva bør gjestene tenke på i bygget?", match: ["nabo", "stille"] },
    { category: "home", title: "Vaskemaskin", hint: "Hvordan virker vaskemaskinen, og hvor henger man tøyet?", match: ["vask", "tøy"] },
    { category: "local", title: "Kollektivtransport", hint: "Nærmeste buss, trikk eller tog – og hvordan kjøpe billett.", match: ["buss", "trikk", "tog", "kollektiv", "t-bane"] },
  ],
  house: [
    { category: "home", title: "Hage og uteområde", hint: "Grill, hagemøbler, lekeapparater – og hva som gjelder for bruk.", match: ["hage", "grill", "uteområd"] },
    { category: "home", title: "Vaskemaskin", hint: "Hvordan virker vaskemaskinen, og hvor henger man tøyet?", match: ["vask", "tøy"] },
    { category: "rules", title: "Naboer", hint: "Hva bør gjestene tenke på med tanke på naboene?", match: ["nabo"] },
  ],
  other: [],
};

const normalize = (s: string) => s.toLowerCase();

/** Suggested topics for this kind of place that the guide doesn't cover yet. */
export function missingStarterTopics(type: PropertyType | null, existingTitles: string[]): StarterTopic[] {
  const titles = existingTitles.map(normalize);
  const topics = [...(type ? BY_TYPE[type] : []), ...COMMON];
  const seen = new Set<string>();
  return topics.filter((t) => {
    if (seen.has(t.title)) return false;
    seen.add(t.title);
    return !t.match.some((m) => titles.some((title) => title.includes(m)));
  });
}

export function isPropertyType(value: unknown): value is PropertyType {
  return typeof value === "string" && (PROPERTY_TYPES as readonly string[]).includes(value);
}

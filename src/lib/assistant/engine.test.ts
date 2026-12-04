import { describe, expect, it } from "vitest";
import type { GuestGuide } from "@/lib/domain/guide";
import { answerFromGuide } from "./engine";

const item = (id: string, category: GuestGuide["items"][number]["category"], title: string, body: string, details = {}) => ({
  id,
  category,
  title,
  body,
  details,
  featured: false,
  aliases: [] as string[],
});

const guide: GuestGuide = {
  property: {
    id: "p",
    slug: "fjellro-abc12",
    name: "Fjellro",
    area: "Hemsedal",
    address: "Fjellvegen 12, 3560 Hemsedal",
    tagline: null,
    welcomeMessage: null,
    maxGuests: 6,
    bedrooms: 3,
    amenities: ["sauna"],
    checkInTime: "15:00",
    checkOutTime: "11:00",
    wifiNetwork: "Fjellro-gjest",
    wifiPassword: "tyttebaer42",
    hostName: "Kari",
    hostPhone: "+47 400 00 000",
    hostEmail: null,
    contentLanguage: "nb",
    status: "published",
    updatedAt: "2026-12-01T00:00:00Z",
  },
  photos: [],
  extras: [],
  items: [
    item("key", "arrival", "Nøkkelboks", "Nøkkelboksen henger til venstre for inngangsdøra. Koden får dere på SMS."),
    item("park", "arrival", "Parkering", "Parker på gruslommen ved bommen, plass til to biler."),
    item("sauna", "home", "Badstue", "1. Slå på bryteren bak døra\n2. Vent ca. 45 minutter"),
    item("fire", "home", "Peis", "Åpne spjeldet helt før dere tenner. Bjørkeved ligger i boden."),
    item("rules", "rules", "Husregler", "- Ingen røyking innendørs\n- Hund er velkommen etter avtale"),
    item(
      "leave",
      "departure",
      "Før dere drar",
      "- Ta ut søppel til containeren ved bommen\n- Kjør oppvaskmaskinen\n- Skru ned varmen til 16 grader\n- Legg nøkkelen i nøkkelboksen",
    ),
    item("cafe", "local", "Kafé Skarvet", "Hyggelig kafé med god kanelbolle.", { kind: "cafe" }),
    item("safety", "safety", "Nødinfo", "Brannslukker står i gangen. Legevakt i Gol."),
  ],
};

const ask = (q: string, locale: "nb" | "en" = "nb") => answerFromGuide(guide, q, locale);

describe("answerFromGuide", () => {
  it.each([
    ["Hvordan fungerer badstuen?", "sauna"],
    ["Hvor lenge tar badstua å varme opp?", "sauna"],
    ["How does the sauna work?", "sauna"],
    ["Hvor kan vi parkere?", "park"],
    ["Where can we park the car?", "park"],
    ["Hvor finner vi nøkkelen?", "key"],
    ["What's the door code?", "key"],
    ["Hvordan fyrer vi i peisen?", "fire"],
    ["How do we light the fireplace?", "fire"],
    ["Er hund tillatt?", "rules"],
    ["Can we smoke inside?", "rules"],
    ["Hvor kaster vi søppel?", "leave"],
    ["Any good cafés nearby?", "cafe"],
    ["Hvor er brannslukkeren?", "safety"],
  ])("%s → %s", (question, expected) => {
    const result = ask(question, /^[A-Z][a-z]+ /.test(question) && !/[æøå]/i.test(question) && /\b(the|we|any|can|how|what|where)\b/i.test(question) ? "en" : "nb");
    expect(result.status).toBe("answered");
    expect(result.sourceIds[0]).toBe(expected);
  });

  it("answers Wi-Fi from structured facts, in the guest's language", () => {
    expect(ask("Hva er wifi-passordet?").answer).toContain("Passord: tyttebaer42");
    const en = ask("What's the wifi password?", "en");
    expect(en.status).toBe("answered");
    expect(en.answer).toContain("Password: tyttebaer42");
  });

  it("answers check-in and check-out times", () => {
    expect(ask("Når kan vi sjekke inn?").answer).toContain("15:00");
    expect(ask("When is check-out?", "en").answer).toContain("by 11:00");
  });

  it("gives emergency numbers first", () => {
    const result = ask("Det brenner, hva gjør vi?");
    expect(result.answer.startsWith("Ved nødsituasjon")).toBe(true);
    expect(result.sourceIds).toContain("safety");
  });

  it("admits when the guide doesn't cover something, and points to the host", () => {
    const result = ask("Er det svømmehall i nærheten?");
    expect(result.status).toBe("unknown");
    expect(result.sourceIds).toEqual([]);
    expect(result.answer).toContain("Kari");
  });

  it("handles greetings without logging a gap", () => {
    expect(ask("Hei!").status).toBe("refused");
    expect(ask("Thanks", "en").status).toBe("refused");
  });

  it("answers English questions with the English translation when one exists", () => {
    const translated: GuestGuide = {
      ...guide,
      items: guide.items.map((i) =>
        i.id === "sauna"
          ? { ...i, translation: { title: "Sauna", body: "1. Turn on the switch behind the door\n2. Wait about 45 minutes" } }
          : i,
      ),
    };
    const en = answerFromGuide(translated, "How long does the sauna take to heat up?", "en");
    expect(en.sourceIds[0]).toBe("sauna");
    expect(en.answer).toContain("Turn on the switch");
    const withRules: GuestGuide = {
      ...translated,
      items: translated.items.map((i) =>
        i.id === "rules"
          ? { ...i, translation: { title: "House rules", body: "- No smoking indoors\n- Dogs are welcome by prior arrangement" } }
          : i,
      ),
    };
    expect(answerFromGuide(withRules, "Can we bring our dog?", "en").sourceIds[0]).toBe("rules");
    // Norwegian guests still get the host's original words.
    expect(answerFromGuide(translated, "Hvordan fungerer badstuen?", "nb").answer).toContain("Slå på bryteren");
  });

  it("answers with the relevant lines instead of the whole entry", () => {
    const result = ask("Hvor kaster vi søppel?");
    expect(result.sourceIds[0]).toBe("leave");
    expect(result.partial).toBe(true);
    expect(result.answer).toContain("søppel");
    expect(result.answer).not.toContain("oppvaskmaskinen");
  });

  it("keeps numbered steps together", () => {
    const result = ask("Hvordan fungerer badstuen?");
    expect(result.partial).toBe(false);
    expect(result.answer).toContain("45 minutter");
  });

  it("learns from phrasings the host linked to an entry", () => {
    const question = "Er det lov å ta med firbeinte venner?";
    expect(ask(question).status).toBe("unknown");
    const learned: GuestGuide = {
      ...guide,
      items: guide.items.map((i) => (i.id === "rules" ? { ...i, aliases: [question] } : i)),
    };
    const result = answerFromGuide(learned, question, "nb");
    expect(result.sourceIds[0]).toBe("rules");
    // Small variations in punctuation/case still match.
    expect(answerFromGuide(learned, "er det lov å ta med firbeinte venner", "nb").sourceIds[0]).toBe("rules");
  });

  it.each([
    ["de", "Wo können wir parken?", "park"],
    ["de", "Wie funktioniert die Sauna?", "sauna"],
    ["fr", "Où pouvons-nous nous garer ?", "park"],
    ["nl", "Mogen we de hond meenemen?", "rules"],
    ["es", "¿Dónde tiramos la basura?", "leave"],
  ] as const)("understands %s: %s", (locale, question, expected) => {
    expect(answerFromGuide(guide, question, locale).sourceIds[0]).toBe(expected);
  });

  it("gives fixed answers in the guest's language", () => {
    expect(answerFromGuide(guide, "Wie lautet das WLAN-Passwort?", "de").answer).toContain("Passwort: tyttebaer42");
    expect(answerFromGuide(guide, "¿Cuál es la contraseña del wifi?", "es").answer).toContain("Contraseña: tyttebaer42");
    expect(answerFromGuide(guide, "Quand est le départ ?", "fr").answer).toContain("avant 11:00");
  });

  it("only knows what it is given — no private notes exist in its input", () => {
    const result = ask("Hva er koden til boden for vaskebyrået?");
    expect(result.answer).not.toMatch(/4471|Rent AS/);
  });
});

import { describe, expect, it } from "vitest";
import { extractFacts, parseGuideText } from "./parse-text";

const welcomeLetter = `Velkommen til Fjellro!

Wifi: Fjellro-gjest
Passord: tyttebaer42

Innsjekk fra kl 15, utsjekk innen kl. 11:00. Hytta har plass til 6 gjester.

Nøkkelen ligger i nøkkelboksen ved døra. Koden får dere på SMS dagen før.

Badstuen tar ca. 45 minutter å varme opp. Bryteren sitter bak døra.

Søppel kastes i containeren ved bommen. Husk kildesortering.

Spisesteder:
Kafé Skarvet har gode kanelboller.
Restaurant Hallingstuene er fin til middag.

Til vaskehjelpen:
Rent AS kommer tirsdager. Ekstra sengetøy ligger i boden.

Ring meg på +47 400 00 000 eller send e-post til kari@example.no om noe skulle skje.

Hilsen Kari`;

describe("extractFacts", () => {
  it("finds Wi-Fi, times, contact and capacity", () => {
    expect(extractFacts(welcomeLetter)).toEqual({
      wifiNetwork: "Fjellro-gjest",
      wifiPassword: "tyttebaer42",
      checkInTime: "15:00",
      checkOutTime: "11:00",
      hostPhone: "+47 400 00 000",
      hostEmail: "kari@example.no",
      maxGuests: 6,
      address: null,
    });
  });

  it("returns nulls when nothing is stated", () => {
    const facts = extractFacts("Bare litt tekst om fjellet.");
    expect(Object.values(facts).every((v) => v === null)).toBe(true);
  });
});

describe("parseGuideText", () => {
  const { items } = parseGuideText(welcomeLetter);
  const byTitle = (title: string) => items.find((i) => i.title === title);

  it("splits paragraphs into named, categorised entries", () => {
    expect(byTitle("Nøkler og inngang")).toMatchObject({ category: "arrival", visibility: "guest" });
    expect(byTitle("Badstue")).toMatchObject({ category: "home" });
    expect(byTitle("Søppel og kildesortering")).toMatchObject({ category: "departure" });
  });

  it("keeps headed sections together under their heading", () => {
    const food = byTitle("Spisesteder");
    expect(food).toMatchObject({ category: "local" });
    expect(food!.body).toContain("Kafé Skarvet");
    expect(food!.body).toContain("Hallingstuene");
  });

  it("routes notes for cleaners to the private area", () => {
    expect(byTitle("Til vaskehjelpen")).toMatchObject({ category: "operations", visibility: "private" });
  });

  it("skips greetings, sign-offs and fact-only blocks", () => {
    const titles = items.map((i) => i.title);
    expect(titles.some((t) => /Velkommen|Hilsen/.test(t))).toBe(false);
    expect(items.some((i) => i.body.startsWith("Wifi:"))).toBe(false);
    expect(items.some((i) => i.body.includes("kari@example.no"))).toBe(false);
  });

  it("keeps the host's own words", () => {
    expect(byTitle("Badstue")!.body).toBe("Badstuen tar ca. 45 minutter å varme opp. Bryteren sitter bak døra.");
  });

  it("never lets a heading swallow an unrelated later paragraph", () => {
    const parsed = parseGuideText("Til vaskehjelpen:\nSkift sengetøy.\n\nVarmepumpa styres fra stua.");
    expect(parsed.items).toEqual([
      expect.objectContaining({ title: "Til vaskehjelpen", body: "Skift sengetøy.", visibility: "private" }),
      expect.objectContaining({ title: "Oppvarming", category: "home", visibility: "guest" }),
    ]);
  });

  it("supports markdown headings and bullet lists", () => {
    const parsed = parseGuideText("# Peis\n- Åpne spjeldet\n- Tenn med never\n\n# Parkering\nTo plasser ved bommen.");
    expect(parsed.items).toEqual([
      expect.objectContaining({ title: "Peis", body: "- Åpne spjeldet\n- Tenn med never", category: "home" }),
      expect.objectContaining({ title: "Parkering", category: "arrival" }),
    ]);
  });
});

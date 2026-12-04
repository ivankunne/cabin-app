import { describe, expect, it } from "vitest";
import { detectQuestionLocale } from "./language";

describe("detectQuestionLocale", () => {
  it.each([
    ["What is the wifi password?", "en"],
    ["Where can we park the car?", "en"],
    ["How do I turn on the sauna", "en"],
    ["Hvor er nærmeste butikk?", "nb"],
    ["Hva er koden til døra", "nb"],
    ["Kan vi ha med hund", "nb"],
    ["Wo ist der nächste Supermarkt?", "de"],
    ["Wie funktioniert die Sauna", "de"],
    ["Waar kunnen we de auto parkeren?", "nl"],
    ["Où est la clé ?", "fr"],
    ["¿Dónde está el supermercado?", "es"],
  ])("%s → %s", (q, locale) => {
    expect(detectQuestionLocale(q)).toBe(locale);
  });

  it("stays out of it when unsure", () => {
    expect(detectQuestionLocale("wifi")).toBeNull();
    expect(detectQuestionLocale("sauna?")).toBeNull();
  });
});

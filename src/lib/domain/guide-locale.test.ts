import { describe, expect, it } from "vitest";
import { fallbackLocale, type GuestGuide, isCompleteIn } from "./guide";

const guide = (opts: { tagline?: boolean; translated: boolean[] }): GuestGuide =>
  ({
    property: {
      contentLanguage: "nb",
      tagline: opts.tagline ? "Laftet hytte" : null,
      welcomeMessage: null,
      translation: opts.tagline && opts.translated.every(Boolean) ? { tagline: "Log cabin", welcomeMessage: null } : null,
    },
    photos: [],
    extras: [],
    items: opts.translated.map((t, i) => ({
      id: String(i),
      category: "home",
      title: "Badstue",
      body: "…",
      details: {},
      featured: false,
      aliases: [],
      translation: t ? { title: "Sauna", body: "…" } : null,
    })),
  }) as unknown as GuestGuide;

describe("isCompleteIn", () => {
  it("is always complete in the original language", () => {
    expect(isCompleteIn(guide({ translated: [false] }), "nb")).toBe(true);
  });
  it("needs every entry and the tagline translated", () => {
    expect(isCompleteIn(guide({ translated: [true, true] }), "en")).toBe(true);
    expect(isCompleteIn(guide({ translated: [true, false] }), "en")).toBe(false);
    expect(isCompleteIn(guide({ tagline: true, translated: [true] }), "en")).toBe(true);
  });
});

describe("fallbackLocale", () => {
  it("prefers the guest's language, then English, then the original", () => {
    expect(fallbackLocale("nl", ["nb", "en", "nl"], "nb")).toBe("nl");
    expect(fallbackLocale("nl", ["nb", "en"], "nb")).toBe("en");
    expect(fallbackLocale("nl", ["nb"], "nb")).toBe("nb");
  });
});

import { describe, expect, it } from "vitest";
import { resolveGuestLocale } from "@/lib/i18n/guest-locale";
import { knowledgeItemSchema } from "@/lib/validation/knowledge";
import { propertyDetailsSchema } from "@/lib/validation/property";
import { computeReadiness } from "./readiness";
import { guideSlug, slugify } from "./slug";

const PROPERTY_ID = "6f1c2a52-4b8e-4c43-9a0e-0c5d2b8b1f10";

describe("slugify", () => {
  it("transliterates Norwegian letters", () => {
    expect(slugify("Hytta på Ålfjell – Ærlig & Øde")).toBe("hytta-pa-alfjell-aerlig-ode");
  });
  it("produces unguessable guide slugs with a readable base", () => {
    const slug = guideSlug("Fjellro");
    expect(slug).toMatch(/^fjellro-[a-hj-km-np-z2-9]{5}$/);
    expect(guideSlug("Fjellro")).not.toBe(slug);
  });
  it("falls back when the name has no usable characters", () => {
    expect(guideSlug("🏔️", () => 0)).toBe("sted-aaaaa");
  });
});

describe("resolveGuestLocale", () => {
  it("prefers an explicit choice", () => {
    expect(resolveGuestLocale("en", "nb-NO,nb;q=0.9")).toBe("en");
  });
  it("uses Norwegian for nb/nn/no browsers", () => {
    expect(resolveGuestLocale(undefined, "nn-NO,en;q=0.5")).toBe("nb");
    expect(resolveGuestLocale(undefined, "no")).toBe("nb");
  });
  it("supports German, Dutch, French and Spanish; Swedes and Danes get Norwegian", () => {
    expect(resolveGuestLocale(undefined, "de-DE,de;q=0.9")).toBe("de");
    expect(resolveGuestLocale(undefined, "nl-NL")).toBe("nl");
    expect(resolveGuestLocale(undefined, "fr-FR,en;q=0.5")).toBe("fr");
    expect(resolveGuestLocale(undefined, "es")).toBe("es");
    expect(resolveGuestLocale(undefined, "sv-SE,en;q=0.5")).toBe("nb");
  });

  it("falls back to English for everyone else, respecting q-values", () => {
    expect(resolveGuestLocale(undefined, "it-IT,pl;q=0.9")).toBe("en");
    expect(resolveGuestLocale(undefined, "it-IT,de;q=0.9")).toBe("de");
    expect(resolveGuestLocale(undefined, "en;q=0.4,nb;q=0.8")).toBe("nb");
    expect(resolveGuestLocale(undefined, null)).toBe("en");
  });
});

describe("knowledgeItemSchema", () => {
  const base = { propertyId: PROPERTY_ID, title: "Vaskebyrå", body: "Ring Rent AS" };

  it("forces operations knowledge to be private and never featured", () => {
    const parsed = knowledgeItemSchema.parse({ ...base, category: "operations", visibility: "guest", isFeatured: true });
    expect(parsed.visibility).toBe("private");
    expect(parsed.isFeatured).toBe(false);
  });

  it("strips details from non-local categories", () => {
    const parsed = knowledgeItemSchema.parse({ ...base, category: "home", details: { kind: "cafe", evil: 1 } });
    expect(parsed.details).toEqual({});
  });

  it("validates local details", () => {
    const ok = knowledgeItemSchema.parse({
      ...base,
      category: "local",
      details: { kind: "cafe", url: "https://example.no", address: "" },
    });
    expect(ok.details).toEqual({ kind: "cafe", url: "https://example.no", address: null });

    const bad = knowledgeItemSchema.safeParse({ ...base, category: "local", details: { url: "javascript:alert(1)" } });
    expect(bad.success).toBe(false);
  });

  it("requires a title", () => {
    expect(knowledgeItemSchema.safeParse({ ...base, title: "  ", category: "home" }).success).toBe(false);
  });
});

describe("propertyDetailsSchema", () => {
  const valid = { name: "Fjellro" };
  it("normalises empty strings to null", () => {
    const parsed = propertyDetailsSchema.parse({ ...valid, area: "", maxGuests: "", checkInTime: "" });
    expect(parsed).toMatchObject({ area: null, maxGuests: null, checkInTime: null });
  });
  it("rejects malformed times, phones and emails", () => {
    const result = propertyDetailsSchema.safeParse({
      ...valid,
      checkInTime: "25:00",
      hostPhone: "call me",
      hostEmail: "nope",
      maxGuests: "0",
    });
    expect(result.success).toBe(false);
    const paths = result.error!.issues.map((i) => i.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["checkInTime", "hostPhone", "hostEmail", "maxGuests"]));
  });
  it("rejects unknown amenities", () => {
    expect(propertyDetailsSchema.safeParse({ ...valid, amenities: ["helipad"] }).success).toBe(false);
  });
});

describe("computeReadiness", () => {
  const empty = {
    wifi_network: null,
    check_in_time: null,
    check_out_time: null,
    host_phone: null,
    host_email: null,
  };
  it("counts only published guest knowledge and structured facts", () => {
    const r = computeReadiness({ property: empty, photoCount: 0, publishedByCategory: {} });
    expect(r.done).toBe(0);
    expect(r.essentialsDone).toBe(false);

    const full = computeReadiness({
      property: { ...empty, wifi_network: "x", check_in_time: "15:00", check_out_time: "11:00", host_phone: "1" },
      photoCount: 2,
      publishedByCategory: { arrival: 1, home: 2, rules: 1, departure: 1, safety: 1, local: 3 },
    });
    expect(full.done).toBe(full.total);
    expect(full.essentialsDone).toBe(true);
  });
});

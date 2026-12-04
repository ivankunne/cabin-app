import { describe, expect, it } from "vitest";
import { guestMessage } from "./messages";
import { missingStarterTopics } from "./property-types";
import { nights, stayPhase } from "./stays";

describe("stays", () => {
  it("knows where a stay is relative to today", () => {
    expect(stayPhase("2026-12-10", "2026-12-14", "2026-12-04")).toBe("upcoming");
    expect(stayPhase("2026-12-01", "2026-12-04", "2026-12-04")).toBe("active");
    expect(stayPhase("2026-11-20", "2026-11-25", "2026-12-04")).toBe("past");
    expect(nights("2026-12-10", "2026-12-14")).toBe(4);
  });
});

describe("starter topics", () => {
  it("suggests type-specific topics and skips what's covered", () => {
    const titles = missingStarterTopics("cabin", ["Peisen", "Wi-Fi", "Nøkkelboks"]).map((t) => t.title);
    expect(titles).toContain("Vei og brøyting");
    expect(titles).not.toContain("Peis og ved");
    expect(titles).not.toContain("Nøkler og innsjekk");
    expect(missingStarterTopics(null, []).some((t) => t.title === "Båt og brygge")).toBe(false);
  });
});

describe("guest messages", () => {
  it("fills in name, times and link", () => {
    const msg = guestMessage("departure", "nb", {
      propertyName: "Fjellhytta",
      link: "https://x.test/s/abc",
      guestName: "familien Hansen",
      checkOutTime: "11:00",
      hostName: "Kari",
    });
    expect(msg).toContain("Hei familien Hansen!");
    expect(msg).toContain("kl. 11:00");
    expect(msg).toContain("https://x.test/s/abc");
    expect(msg).toMatch(/Hilsen Kari$/);
  });
});

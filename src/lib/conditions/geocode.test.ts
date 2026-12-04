import { describe, expect, it } from "vitest";
import { pickPlace } from "./geocode";

describe("pickPlace", () => {
  it("prefers the well-known valley over a small namesake", () => {
    const results = [
      { navneobjekttype: "Dal", skrivemåte: "Hallingdal", representasjonspunkt: { nord: 58.69, øst: 7.83 } },
      { navneobjekttype: "Dalføre", skrivemåte: "Hallingdal", representasjonspunkt: { nord: 60.67, øst: 8.78 } },
      { navneobjekttype: "Bruk", skrivemåte: "Hallingdal", representasjonspunkt: { nord: 60.66, øst: 10.79 } },
    ];
    expect(pickPlace(results, "Hallingdal")).toEqual({ latitude: 60.67, longitude: 8.78 });
  });

  it("prefers a village over a mountain farm with the same name", () => {
    const results = [
      { navneobjekttype: "Seter/støl", skrivemåte: "Hemsedal", representasjonspunkt: { nord: 58.86, øst: 7.99 } },
      { navneobjekttype: "Bygdelag (bygd)", skrivemåte: "Hemsedal", representasjonspunkt: { nord: 60.85, øst: 8.62 } },
    ];
    expect(pickPlace(results, "Hemsedal")?.latitude).toBe(60.85);
  });
});

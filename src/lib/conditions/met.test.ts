import { describe, expect, it } from "vitest";
import { weatherKind } from "./met";

describe("weatherKind", () => {
  it.each([
    ["clearsky_day", "clear"],
    ["fair_night", "partly"],
    ["partlycloudy_polartwilight", "partly"],
    ["cloudy", "cloudy"],
    ["fog", "fog"],
    ["lightrainshowers_day", "rain"],
    ["heavysleet", "sleet"],
    ["snowshowersandthunder_day", "thunder"],
    ["lightsnow", "snow"],
  ])("%s → %s", (symbol, kind) => {
    expect(weatherKind(symbol)).toBe(kind);
  });
});

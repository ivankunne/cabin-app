import { afterEach, describe, expect, it, vi } from "vitest";
import { isCronRequest } from "./cron";

const req = (auth?: string) => new Request("https://x.test/api/cron/x", { headers: auth ? { authorization: auth } : {} });

describe("isCronRequest", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("accepts only the exact bearer secret", () => {
    vi.stubEnv("CRON_SECRET", "a".repeat(32));
    expect(isCronRequest(req(`Bearer ${"a".repeat(32)}`))).toBe(true);
    expect(isCronRequest(req(`Bearer ${"b".repeat(32)}`))).toBe(false);
    expect(isCronRequest(req())).toBe(false);
  });

  it("refuses everything when the secret is missing or too short", () => {
    vi.stubEnv("CRON_SECRET", "short");
    expect(isCronRequest(req("Bearer short"))).toBe(false);
  });
});

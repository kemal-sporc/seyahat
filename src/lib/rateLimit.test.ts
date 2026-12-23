import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, getClientIp, resetRateLimitForTests } from "./rateLimit";

describe("rateLimit", () => {
  beforeEach(() => {
    resetRateLimitForTests();
  });

  it("dakikada 5 isteğe kadar izin verir, 6. istekte engeller", () => {
    const now = 1_000_000;
    for (let i = 0; i < 5; i += 1) {
      const res = checkRateLimit("10.0.0.1", 5, 60_000, now + i * 100);
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(4 - i);
    }

    const blocked = checkRateLimit("10.0.0.1", 5, 60_000, now + 1000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it("pencere süresi dolduğunda yeniden izin verir", () => {
    const now = 2_000_000;
    for (let i = 0; i < 5; i += 1) {
      checkRateLimit("10.0.0.2", 5, 60_000, now);
    }
    expect(checkRateLimit("10.0.0.2", 5, 60_000, now + 1000).allowed).toBe(
      false
    );
    expect(checkRateLimit("10.0.0.2", 5, 60_000, now + 60_001).allowed).toBe(
      true
    );
  });

  it("x-forwarded-for başlığından ilk IP'yi çıkarır", () => {
    const req = new Request("http://localhost/api/plan", {
      headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.1" },
    });
    expect(getClientIp(req)).toBe("203.0.113.9");
  });
});

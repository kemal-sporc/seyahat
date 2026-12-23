import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_IZMIT_PLAN, SAMPLE_IZMIT_REQUEST } from "@/lib/sample";
import { resetRateLimitForTests } from "@/lib/rateLimit";

const mockGenerateTripPlan = vi.fn();

vi.mock("@/lib/gemini", () => ({
  GeminiApiError: class GeminiApiError extends Error {
    status: number;
    constructor(message: string, status = 500) {
      super(message);
      this.name = "GeminiApiError";
      this.status = status;
    }
  },
  generateTripPlan: (...args: unknown[]) => mockGenerateTripPlan(...args),
}));

import { GeminiApiError } from "@/lib/gemini";
import { POST } from "./route";

function makeRequest(body: unknown, ip = "192.168.1.10"): Request {
  return new Request("http://localhost/api/plan", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/plan", () => {
  beforeEach(() => {
    resetRateLimitForTests();
    mockGenerateTripPlan.mockReset();
  });

  it("geçerli 1 veya 5 günlük istekte sahte Gemini planını 200 ile döner", async () => {
    mockGenerateTripPlan.mockResolvedValueOnce(SAMPLE_IZMIT_PLAN);

    const res = await POST(
      makeRequest({ ...SAMPLE_IZMIT_REQUEST, days: 1 })
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.city).toBe(SAMPLE_IZMIT_PLAN.city);
    expect(mockGenerateTripPlan).toHaveBeenCalledTimes(1);
  });

  it("geçersiz şehir veya gün sayısında 400 doğrulama hatası döner", async () => {
    const res = await POST(
      makeRequest({ ...SAMPLE_IZMIT_REQUEST, city: "A", days: 8 })
    );
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBeTruthy();
    expect(mockGenerateTripPlan).not.toHaveBeenCalled();
  });

  it("GeminiApiError fırlatıldığında ilgili HTTP durum kodunu döner", async () => {
    mockGenerateTripPlan.mockRejectedValueOnce(
      new GeminiApiError("Sunucuda GEMINI_API_KEY tanımlı değil.", 500)
    );

    const res = await POST(makeRequest(SAMPLE_IZMIT_REQUEST));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toContain("GEMINI_API_KEY");
  });

  it("aynı IP'den dakikada 5'ten fazla istekte 429 hız sınırı döner", async () => {
    mockGenerateTripPlan.mockResolvedValue(SAMPLE_IZMIT_PLAN);

    for (let i = 0; i < 5; i += 1) {
      const okRes = await POST(makeRequest(SAMPLE_IZMIT_REQUEST, "10.10.10.10"));
      expect(okRes.status).toBe(200);
    }

    const limitedRes = await POST(
      makeRequest(SAMPLE_IZMIT_REQUEST, "10.10.10.10")
    );
    expect(limitedRes.status).toBe(429);
    expect(limitedRes.headers.get("Retry-After")).toBeTruthy();
  });
});

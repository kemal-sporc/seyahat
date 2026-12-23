import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_IZMIT_PLAN, SAMPLE_IZMIT_REQUEST } from "@/lib/sample";
import { resetRateLimitForTests } from "@/lib/rateLimit";

const mockRegenerateDayPlan = vi.fn();
const mockSuggestStopAlternatives = vi.fn();

vi.mock("@/lib/gemini", () => ({
  GeminiApiError: class GeminiApiError extends Error {
    status: number;
    constructor(message: string, status = 500) {
      super(message);
      this.name = "GeminiApiError";
      this.status = status;
    }
  },
  regenerateDayPlan: (...args: unknown[]) => mockRegenerateDayPlan(...args),
  suggestStopAlternatives: (...args: unknown[]) =>
    mockSuggestStopAlternatives(...args),
}));

import { POST } from "./route";

function makeRequest(body: unknown, ip = "192.168.1.20"): Request {
  return new Request("http://localhost/api/regenerate-day", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/regenerate-day", () => {
  beforeEach(() => {
    resetRateLimitForTests();
    mockRegenerateDayPlan.mockReset();
    mockSuggestStopAlternatives.mockReset();
  });

  it("tek günü kapalı mekan ağırlıklı seçeneğiyle yeniler", async () => {
    const sampleDay = SAMPLE_IZMIT_PLAN.days[0];
    mockRegenerateDayPlan.mockResolvedValueOnce(sampleDay);

    const res = await POST(
      makeRequest({
        request: SAMPLE_IZMIT_REQUEST,
        day: 1,
        excludedStopNames: ["Seka Park"],
        preferIndoor: true,
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.day).toBe(1);
    expect(mockRegenerateDayPlan).toHaveBeenCalledWith(
      expect.objectContaining({ day: 1, preferIndoor: true })
    );
  });

  it("mode=alternatives olduğunda 3 alternatif durak döner", async () => {
    const targetStop = SAMPLE_IZMIT_PLAN.days[0].stops[0];
    mockSuggestStopAlternatives.mockResolvedValueOnce([
      targetStop,
      targetStop,
      targetStop,
    ]);

    const res = await POST(
      makeRequest({
        mode: "alternatives",
        request: SAMPLE_IZMIT_REQUEST,
        day: 1,
        area: SAMPLE_IZMIT_PLAN.days[0].area,
        targetStop,
        excludedStopNames: [],
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.alternatives).toHaveLength(3);
  });
});

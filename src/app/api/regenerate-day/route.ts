import { NextResponse } from "next/server";
import {
  GeminiApiError,
  regenerateDayPlan,
  suggestStopAlternatives,
} from "@/lib/gemini";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import {
  RegenerateDayRequestSchema,
  SuggestAlternativesRequestSchema,
} from "@/lib/schema";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "Çok fazla istek gönderdiniz (dakikada en fazla 5 istek). Lütfen biraz sonra tekrar deneyin.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Geçersiz JSON istek gövdesi." },
      { status: 400 }
    );
  }

  const isAlternativesRequest =
    typeof body === "object" &&
    body !== null &&
    "mode" in body &&
    (body as { mode?: unknown }).mode === "alternatives";

  if (isAlternativesRequest) {
    const parsed = SuggestAlternativesRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Alternatif öneri verileri doğrulanamadı.",
        },
        { status: 400 }
      );
    }

    try {
      const alternatives = await suggestStopAlternatives(parsed.data);
      return NextResponse.json({ alternatives }, { status: 200 });
    } catch (error) {
      if (error instanceof GeminiApiError) {
        return NextResponse.json(
          { error: error.message, ...(error.code ? { code: error.code } : {}) },
          { status: error.status }
        );
      }
      console.error("[POST /api/regenerate-day] Alternatif öneri hatası:", error);
      return NextResponse.json(
        {
          error: "Alternatif duraklar önerilirken bir sunucu hatası oluştu.",
          code: "INTERNAL_SERVER_ERROR",
        },
        { status: 500 }
      );
    }
  }

  const parsed = RegenerateDayRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Gün yenileme verileri doğrulanamadı.",
      },
      { status: 400 }
    );
  }

  try {
    const dayPlan = await regenerateDayPlan(parsed.data);
    return NextResponse.json(dayPlan, { status: 200 });
  } catch (error) {
    if (error instanceof GeminiApiError) {
      return NextResponse.json(
        { error: error.message, ...(error.code ? { code: error.code } : {}) },
        { status: error.status }
      );
    }
    console.error("[POST /api/regenerate-day] Beklenmeyen sunucu hatası:", error);
    return NextResponse.json(
      {
        error: "Gün yenilenirken beklenmeyen bir sunucu hatası oluştu.",
        code: "INTERNAL_SERVER_ERROR",
      },
      { status: 500 }
    );
  }
}

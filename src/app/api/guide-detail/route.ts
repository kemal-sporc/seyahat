import { NextResponse } from "next/server";
import { GeminiApiError, generateGuideDetail } from "@/lib/gemini";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { GuideDetailRequestSchema } from "@/lib/schema";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "Çok fazla istek gönderdiniz. Lütfen biraz sonra tekrar deneyin.",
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

  const parsed = GuideDetailRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Rehber isteği doğrulanamadı.",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  try {
    const detail = await generateGuideDetail(parsed.data);
    return NextResponse.json(detail, { status: 200 });
  } catch (error) {
    if (error instanceof GeminiApiError) {
      return NextResponse.json(
        { error: error.message, ...(error.code ? { code: error.code } : {}) },
        { status: error.status }
      );
    }
    console.error("[POST /api/guide-detail] Beklenmeyen sunucu hatası:", error);
    return NextResponse.json(
      {
        error: "Detaylı rehber hazırlanırken beklenmeyen bir hata oluştu.",
        code: "INTERNAL_SERVER_ERROR",
      },
      { status: 500 }
    );
  }
}

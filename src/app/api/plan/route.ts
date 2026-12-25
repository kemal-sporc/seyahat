import { NextResponse } from "next/server";
import { GeminiApiError, generateTripPlan } from "@/lib/gemini";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { TripRequestSchema } from "@/lib/schema";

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

  const parsed = TripRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Form verileri doğrulanamadı.",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  try {
    const plan = await generateTripPlan(parsed.data);
    return NextResponse.json(plan, { status: 200 });
  } catch (error) {
    if (error instanceof GeminiApiError) {
      return NextResponse.json(
        { error: error.message, ...(error.code ? { code: error.code } : {}) },
        { status: error.status }
      );
    }
    console.error("[POST /api/plan] Beklenmeyen sunucu hatası:", error);
    return NextResponse.json(
      {
        error: "Rota oluşturulurken beklenmeyen bir hata oluştu.",
        code: "INTERNAL_SERVER_ERROR",
      },
      { status: 500 }
    );
  }
}

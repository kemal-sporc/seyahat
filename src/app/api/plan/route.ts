import { NextResponse } from "next/server";
import { GeminiApiError, generateTripPlan } from "@/lib/gemini";
import { TripRequestSchema } from "@/lib/schema";

export async function POST(request: Request) {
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
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Rota oluşturulurken beklenmeyen bir hata oluştu." },
      { status: 500 }
    );
  }
}

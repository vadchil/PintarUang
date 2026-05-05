import { generateRecommendation } from "@/lib/recommendation";
import { generateWithOpenRouter } from "@/server/openrouter";
import { publicError, rateLimit, rejectLargeRequest, secureJson } from "@/server/security";
import { validateSurveyInput } from "@/server/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const sizeError = rejectLargeRequest(request, 8_192);

  if (sizeError) {
    return sizeError;
  }

  const limitError = rateLimit(request, "recommendations", 12, 60_000);

  if (limitError) {
    return limitError;
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return secureJson(
      {
        ok: false,
        error: {
          code: "INVALID_JSON",
          message: "Request body harus JSON valid."
        }
      },
      { status: 400 }
    );
  }

  const validation = validateSurveyInput(payload);

  if (!validation.ok) {
    return secureJson(
      {
        ok: false,
        error: validation.error
      },
      { status: validation.status }
    );
  }

  const forceFallback = request.headers.get("x-pintaruang-ai-mode") === "fallback";

  if (!forceFallback) {
    try {
      const ai = await generateWithOpenRouter(validation.data);

      if (!ai) {
        return publicError(
          "AI_NOT_CONFIGURED",
          "Layanan rekomendasi belum siap. Coba lagi nanti.",
          503
        );
      }

      return secureJson({
        ok: true,
        source: "openrouter",
        model: ai.model,
        generationId: ai.generationId,
        usage: ai.usage,
        input: validation.data,
        result: ai.result
      });
    } catch {
      return publicError(
        "AI_PROVIDER_ERROR",
        "Layanan rekomendasi sedang tidak tersedia. Coba lagi beberapa saat lagi.",
        502
      );
    }
  }

  return secureJson({
    ok: true,
    source: "fallback",
    input: validation.data,
    result: generateRecommendation(validation.data)
  });
}

export function GET() {
  if (process.env.NODE_ENV === "production") {
    return publicError("METHOD_NOT_ALLOWED", "Gunakan POST /api/recommendations.", 405);
  }

  return secureJson({
    ok: true,
    endpoint: "POST /api/recommendations",
    body: {
      amount: "number | formatted string, minimal 10000",
      status: "mahasiswa | bekerja | pengusaha",
      priority: "hemat | investasi | traveling | gaya_hidup",
      notes: "string, optional, max 500 chars"
    },
    headers: {
      "x-pintaruang-ai-mode": "fallback untuk mode rekomendasi cadangan"
    },
    response: {
      ok: true,
      source: "ai | fallback",
      result: "AllocationResult"
    }
  });
}

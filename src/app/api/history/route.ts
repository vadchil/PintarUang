import { createBudgetHistory, getSupabaseStatus, listBudgetHistory } from "@/server/supabase";
import { hashClientIdentifier, publicError, rateLimit, rejectLargeRequest, secureJson } from "@/server/security";
import { validateHistoryPayload, validateUserId } from "@/server/validation";

export const runtime = "nodejs";

function getUserId(request: Request) {
  return request.headers.get("x-pintaruang-user-id") || "";
}

export async function GET(request: Request) {
  const userId = validateUserId(getUserId(request));

  if (!userId.ok) {
    return secureJson({ ok: false, error: userId.error }, { status: 422 });
  }

  const limitError = rateLimit(request, "history-read", 30, 60_000);

  if (limitError) {
    return limitError;
  }

  try {
    const data = await listBudgetHistory(hashClientIdentifier(userId.data));

    if (!data) {
      return secureJson({
        ok: true,
        source: "not_configured",
        data: [],
        supabase: getSupabaseStatus()
      });
    }

    return secureJson({
      ok: true,
      source: "supabase",
      data,
      supabase: getSupabaseStatus()
    });
  } catch {
    return publicError("HISTORY_READ_FAILED", "Gagal membaca history.", 500);
  }
}

export async function POST(request: Request) {
  const sizeError = rejectLargeRequest(request, 32_768);

  if (sizeError) {
    return sizeError;
  }

  const limitError = rateLimit(request, "history-write", 20, 60_000);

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

  const userId = validateUserId(getUserId(request));

  if (!userId.ok) {
    return secureJson({ ok: false, error: userId.error }, { status: 422 });
  }

  const validation = validateHistoryPayload(payload);

  if (!validation.ok) {
    return secureJson({ ok: false, error: validation.error }, { status: validation.status });
  }

  try {
    const saved = await createBudgetHistory({
      userId: hashClientIdentifier(userId.data),
      ...validation.data
    });

    if (!saved) {
      return secureJson(
        {
          ok: false,
          error: {
            code: "SUPABASE_NOT_CONFIGURED",
            message: "Penyimpanan online belum tersedia."
          },
          supabase: getSupabaseStatus()
        },
        { status: 503 }
      );
    }

    return secureJson({
      ok: true,
      source: "supabase",
      data: saved,
      supabase: getSupabaseStatus()
    });
  } catch {
    return publicError("HISTORY_WRITE_FAILED", "Gagal menyimpan history.", 500);
  }
}

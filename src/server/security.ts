import { createHash } from "crypto";
import { NextResponse } from "next/server";

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, RateLimitBucket>();

export const jsonSecurityHeaders = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff"
};

export function secureJson(body: unknown, init?: ResponseInit) {
  return NextResponse.json(body, {
    ...init,
    headers: {
      ...jsonSecurityHeaders,
      ...(init?.headers ?? {})
    }
  });
}

export function getClientIp(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwardedFor || request.headers.get("x-real-ip") || "unknown";
}

export function rateLimit(request: Request, scope: string, limit: number, windowMs: number) {
  const now = Date.now();
  const key = `${scope}:${getClientIp(request)}`;
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, {
      count: 1,
      resetAt: now + windowMs
    });
    return null;
  }

  current.count += 1;

  if (current.count <= limit) {
    return null;
  }

  return secureJson(
    {
      ok: false,
      error: {
        code: "RATE_LIMITED",
        message: "Terlalu banyak request. Coba lagi sebentar."
      }
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.ceil((current.resetAt - now) / 1000))
      }
    }
  );
}

export function rejectLargeRequest(request: Request, maxBytes: number) {
  const contentLength = Number(request.headers.get("content-length"));

  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return secureJson(
      {
        ok: false,
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "Request terlalu besar."
        }
      },
      { status: 413 }
    );
  }

  return null;
}

export function publicError(code: string, message: string, status = 500) {
  return secureJson(
    {
      ok: false,
      error: {
        code,
        message
      }
    },
    { status }
  );
}

export function hashClientIdentifier(value: string) {
  const salt = process.env.PINTARUANG_USER_HASH_SALT || "pintaruang-dev-salt";
  return createHash("sha256").update(`${salt}:${value}`).digest("hex").slice(0, 48);
}

import { NextResponse } from "next/server";
import { getSupabaseStatus } from "@/server/supabase";

export const runtime = "nodejs";

export function GET() {
  const base = {
    ok: true,
    service: "PintarUang API",
    timestamp: new Date().toISOString()
  };

  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(base);
  }

  return NextResponse.json({
    ...base,
    openRouterConfigured: Boolean(process.env.OPENROUTER_API_KEY),
    models: (process.env.OPENROUTER_MODELS || process.env.OPENROUTER_MODEL || "z-ai/glm-4.5-air:free,openai/gpt-oss-120b:free")
      .split(",")
      .map((model) => model.trim())
      .filter(Boolean),
    supabase: getSupabaseStatus()
  });
}

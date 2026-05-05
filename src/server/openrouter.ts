import type { AllocationCategory, AllocationResult, SurveyInput } from "@/types/budget";
import { normalizeAllocations } from "@/lib/recommendation";

type OpenRouterChoice = {
  message?: {
    content?: string | null;
  };
};

type OpenRouterResponse = {
  id?: string;
  model?: string;
  choices?: OpenRouterChoice[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
    cost?: number;
  };
};

type AiAllocationPayload = {
  reasoning?: unknown;
  categories?: unknown;
};

const defaultModels = ["z-ai/glm-4.5-air:free", "openai/gpt-oss-120b:free"];

const allowedIcons = new Set([
  "ShoppingCart",
  "Coffee",
  "PiggyBank",
  "Plane",
  "GraduationCap",
  "BriefcaseBusiness",
  "Sparkles",
  "ShoppingBag",
  "ShieldCheck"
]);

const fallbackColors = ["#0058be", "#006c49", "#994100", "#7c3aed", "#c05400", "#0f766e", "#be123c"];

const allocationSchema = {
  type: "object",
  additionalProperties: false,
  required: ["reasoning", "categories"],
  properties: {
    reasoning: {
      type: "string",
      description: "Penjelasan singkat maksimal 2 kalimat."
    },
    categories: {
      type: "array",
      minItems: 4,
      maxItems: 8,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "label", "percentage", "color", "icon", "description"],
        properties: {
          id: {
            type: "string",
            description: "Identifier kebab-case unik."
          },
          label: {
            type: "string",
            description: "Nama kategori Bahasa Indonesia yang pendek."
          },
          percentage: {
            type: "number",
            minimum: 3,
            maximum: 80,
            description: "Persentase kategori. Total semua kategori harus tepat 100."
          },
          color: {
            type: "string",
            pattern: "^#[0-9a-fA-F]{6}$"
          },
          icon: {
            type: "string",
            enum: Array.from(allowedIcons)
          },
          description: {
            type: "string"
          }
        }
      }
    }
  }
};

function extractJson(content: string) {
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1] ?? content;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("AI response tidak berisi JSON object.");
  }

  return JSON.parse(candidate.slice(start, end + 1)) as AiAllocationPayload;
}

function toCategory(value: unknown, index: number, total: number): AllocationCategory | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const label = typeof record.label === "string" ? record.label.trim() : "";
  const rawId = typeof record.id === "string" ? record.id.trim() : "";
  const percentage = Number(record.percentage);
  const description = typeof record.description === "string" ? record.description.trim() : "";
  const icon = typeof record.icon === "string" && allowedIcons.has(record.icon) ? record.icon : "Sparkles";
  const color = typeof record.color === "string" && /^#[0-9a-f]{6}$/i.test(record.color)
    ? record.color
    : fallbackColors[index % fallbackColors.length];

  if (!label || !Number.isFinite(percentage) || percentage < 3 || percentage > 80) {
    return null;
  }

  return {
    id: rawId || label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `category-${index + 1}`,
    label,
    percentage: Math.round(percentage),
    amount: Math.round((total * percentage) / 100),
    color,
    icon,
    description: description || "Kategori alokasi yang dibuat dari konteks survey."
  };
}

function sanitizeAiResult(payload: AiAllocationPayload, input: SurveyInput): AllocationResult {
  if (!Array.isArray(payload.categories)) {
    throw new Error("AI response tidak memiliki categories array.");
  }

  const categories = payload.categories
    .map((category, index) => toCategory(category, index, input.amount))
    .filter((category): category is AllocationCategory => Boolean(category))
    .slice(0, 8);

  if (categories.length < 4) {
    throw new Error("AI response menghasilkan kurang dari 4 kategori valid.");
  }

  const currentTotal = categories.reduce((sum, category) => sum + category.percentage, 0);
  categories[0].percentage = Math.max(3, categories[0].percentage + 100 - currentTotal);

  const correctedTotal = categories.reduce((sum, category) => sum + category.percentage, 0);
  categories[categories.length - 1].percentage += 100 - correctedTotal;

  const normalized = normalizeAllocations(categories, input.amount);
  const reasoning = typeof payload.reasoning === "string" && payload.reasoning.trim()
    ? payload.reasoning.trim()
    : "AI menyusun alokasi berdasarkan nominal, profil, prioritas, dan catatan tambahan pengguna.";

  return {
    total: input.amount,
    reasoning: reasoning.slice(0, 280),
    categories: normalized
  };
}

function buildPrompt(input: SurveyInput) {
  return [
    "Kamu adalah backend PintarUang, aplikasi alokasi anggaran personal untuk pengguna Indonesia.",
    "Buat rekomendasi alokasi budget dalam JSON valid tanpa markdown.",
    "Kategori harus dinamis berdasarkan status, prioritas, dan catatan. Minimal 4 kategori, maksimal 8 kategori.",
    "Total percentage semua kategori harus tepat 100.",
    "Gunakan label Bahasa Indonesia yang pendek dan manusiawi.",
    "reasoning maksimal 2 kalimat.",
    "Icon hanya boleh salah satu: ShoppingCart, Coffee, PiggyBank, Plane, GraduationCap, BriefcaseBusiness, Sparkles, ShoppingBag, ShieldCheck.",
    "Color harus hex 6 digit.",
    "",
    `Input: ${JSON.stringify(input)}`,
    "",
    "Return shape:",
    JSON.stringify({
      reasoning: "string",
      categories: [
        {
          id: "kebab-case",
          label: "string",
          percentage: 40,
          color: "#0058be",
          icon: "ShoppingCart",
          description: "string"
        }
      ]
    })
  ].join("\n");
}

function getConfiguredModels() {
  const configured = process.env.OPENROUTER_MODELS || process.env.OPENROUTER_MODEL;

  if (!configured) {
    return defaultModels;
  }

  const models = configured
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);

  return models.length > 0 ? models : defaultModels;
}

export async function generateWithOpenRouter(input: SurveyInput) {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    return null;
  }

  const models = getConfiguredModels();
  const primaryModel = models[0] ?? defaultModels[0];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18_000);

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    signal: controller.signal,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost:3000",
      "X-OpenRouter-Title": process.env.OPENROUTER_SITE_NAME || "PintarUang",
      "X-OpenRouter-Categories": "finance,productivity"
    },
    body: JSON.stringify({
      model: primaryModel,
      models,
      route: "fallback",
      temperature: 0.35,
      max_tokens: 900,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "pintaruang_allocation",
          strict: true,
          schema: allocationSchema
        }
      },
      plugins: [{ id: "response-healing" }],
      messages: [
        {
          role: "system",
          content: "Kamu hanya membalas JSON valid sesuai instruksi user."
        },
        {
          role: "user",
          content: buildPrompt(input)
        }
      ]
    })
  }).finally(() => clearTimeout(timeout));

  if (!response.ok) {
    throw new Error(`OpenRouter gagal: ${response.status}`);
  }

  const data = (await response.json()) as OpenRouterResponse;
  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("OpenRouter tidak mengembalikan content.");
  }

  return {
    model: data.model || primaryModel,
    generationId: data.id,
    usage: data.usage,
    result: sanitizeAiResult(extractJson(content), input)
  };
}

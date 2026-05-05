import type { AllocationCategory, AllocationResult, SurveyInput, UserPriority, UserStatus } from "@/types/budget";

const statuses: UserStatus[] = ["mahasiswa", "bekerja", "pengusaha"];
const priorities: UserPriority[] = ["hemat", "investasi", "traveling", "gaya_hidup"];

export type ValidationResult =
  | {
      ok: true;
      data: SurveyInput;
    }
  | {
      ok: false;
      status: number;
      error: {
        code: string;
        message: string;
        fields?: Record<string, string>;
      };
    };

export type HistoryValidationResult =
  | {
      ok: true;
      data: {
        title: string;
        input: SurveyInput;
        result: AllocationResult;
        meta?: {
          source?: string;
          model?: string;
          generationId?: string;
          warning?: string;
        };
      };
    }
  | {
      ok: false;
      status: number;
      error: {
        code: string;
        message: string;
        fields?: Record<string, string>;
      };
    };

export type UserIdValidationResult =
  | {
      ok: true;
      data: string;
    }
  | {
      ok: false;
      error: {
        code: string;
        message: string;
      };
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseAmount(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.replace(/[^\d]/g, "");
    return normalized ? Number(normalized) : Number.NaN;
  }

  return Number.NaN;
}

function sanitizeText(value: string, maxLength: number) {
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

export function validateSurveyInput(payload: unknown): ValidationResult {
  if (!isRecord(payload)) {
    return {
      ok: false,
      status: 400,
      error: {
        code: "INVALID_BODY",
        message: "Request body harus berupa JSON object."
      }
    };
  }

  const fields: Record<string, string> = {};
  const amount = parseAmount(payload.amount);
  const status = payload.status;
  const priority = payload.priority;
  const notes = typeof payload.notes === "string" ? sanitizeText(payload.notes, 500) : "";

  if (!Number.isFinite(amount) || amount < 10000 || amount > 1_000_000_000) {
    fields.amount = "amount harus angka 10000 sampai 1000000000.";
  }

  if (!statuses.includes(status as UserStatus)) {
    fields.status = `status harus salah satu dari: ${statuses.join(", ")}.`;
  }

  if (!priorities.includes(priority as UserPriority)) {
    fields.priority = `priority harus salah satu dari: ${priorities.join(", ")}.`;
  }

  if (notes.length > 500) {
    fields.notes = "notes maksimal 500 karakter.";
  }

  if (Object.keys(fields).length > 0) {
    return {
      ok: false,
      status: 422,
      error: {
        code: "VALIDATION_ERROR",
        message: "Payload survey tidak valid.",
        fields
      }
    };
  }

  return {
    ok: true,
    data: {
      amount: Math.round(amount),
      status: status as UserStatus,
      priority: priority as UserPriority,
      notes
    }
  };
}

function validateAllocationCategory(value: unknown): value is AllocationCategory {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    typeof value.label === "string" &&
    Number.isFinite(Number(value.amount)) &&
    Number.isFinite(Number(value.percentage)) &&
    typeof value.color === "string" &&
    typeof value.icon === "string" &&
    typeof value.description === "string"
  );
}

function validateAllocationResult(value: unknown): AllocationResult | null {
  if (!isRecord(value)) {
    return null;
  }

  const total = Number(value.total);

  if (!Number.isFinite(total) || total < 10000 || typeof value.reasoning !== "string" || !Array.isArray(value.categories)) {
    return null;
  }

  const categories = value.categories.filter(validateAllocationCategory).map((category) => ({
    ...category,
    amount: Math.round(Number(category.amount)),
    percentage: Math.round(Number(category.percentage))
  }));

  if (categories.length < 4 || categories.length > 8) {
    return null;
  }

  return {
    total: Math.round(total),
    reasoning: sanitizeText(value.reasoning, 500),
    categories: categories.map((category) => ({
      ...category,
      id: sanitizeText(category.id, 80),
      label: sanitizeText(category.label, 80),
      color: sanitizeText(category.color, 16),
      icon: sanitizeText(category.icon, 40),
      description: sanitizeText(category.description, 240)
    }))
  };
}

export function validateUserId(value: string): UserIdValidationResult {
  const userId = value.trim();

  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(userId)) {
    return {
      ok: false,
      error: {
        code: "INVALID_USER_ID",
        message: "Header x-pintaruang-user-id wajib berisi identifier 8-80 karakter."
      }
    };
  }

  return {
    ok: true,
    data: userId
  };
}

export function validateHistoryPayload(payload: unknown): HistoryValidationResult {
  if (!isRecord(payload)) {
    return {
      ok: false,
      status: 400,
      error: {
        code: "INVALID_BODY",
        message: "Request body harus berupa JSON object."
      }
    };
  }

  const fields: Record<string, string> = {};
  const survey = validateSurveyInput(payload.input);
  const result = validateAllocationResult(payload.result);
  const title = typeof payload.title === "string" && payload.title.trim()
    ? sanitizeText(payload.title, 80)
    : "Rencana Anggaran";

  if (!survey.ok) {
    fields.input = "input survey tidak valid.";
  }

  if (!result) {
    fields.result = "result alokasi tidak valid.";
  }

  if (Object.keys(fields).length > 0 || !survey.ok || !result) {
    return {
      ok: false,
      status: 422,
      error: {
        code: "VALIDATION_ERROR",
        message: "Payload history tidak valid.",
        fields
      }
    };
  }

  const meta = isRecord(payload.meta)
    ? {
        source: typeof payload.meta.source === "string" ? sanitizeText(payload.meta.source, 40) : undefined,
        model: typeof payload.meta.model === "string" ? sanitizeText(payload.meta.model, 120) : undefined,
        generationId: typeof payload.meta.generationId === "string" ? sanitizeText(payload.meta.generationId, 120) : undefined,
        warning: typeof payload.meta.warning === "string" ? sanitizeText(payload.meta.warning, 300) : undefined
      }
    : undefined;

  return {
    ok: true,
    data: {
      title,
      input: survey.data,
      result,
      meta
    }
  };
}

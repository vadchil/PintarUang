import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AllocationResult, SavedBudgetPlan, SurveyInput } from "@/types/budget";

type BudgetHistoryRow = {
  id: string;
  user_id: string;
  title: string;
  input: SurveyInput;
  result: AllocationResult;
  meta: SavedBudgetPlan["meta"] | null;
  created_at: string;
};

export type CreateBudgetHistoryInput = {
  userId: string;
  title: string;
  input: SurveyInput;
  result: AllocationResult;
  meta?: SavedBudgetPlan["meta"];
};

let cachedClient: SupabaseClient | null = null;

export function getSupabaseStatus() {
  return {
    configured: Boolean(
      process.env.SUPABASE_URL &&
        process.env.SUPABASE_SERVICE_ROLE_KEY
    ),
    hasServiceRole: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  };
}

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
  }

  return cachedClient;
}

function toSavedPlan(row: BudgetHistoryRow): SavedBudgetPlan {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    input: row.input,
    result: row.result,
    meta: row.meta ?? undefined,
    createdAt: row.created_at
  };
}

export async function listBudgetHistory(userId: string) {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from("budget_histories")
    .select("id,user_id,title,input,result,meta,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    throw new Error(error.message);
  }

  return (data as BudgetHistoryRow[]).map(toSavedPlan);
}

export async function createBudgetHistory(input: CreateBudgetHistoryInput) {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from("budget_histories")
    .insert({
      user_id: input.userId,
      title: input.title,
      input: input.input,
      result: input.result,
      meta: input.meta ?? null
    })
    .select("id,user_id,title,input,result,meta,created_at")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return toSavedPlan(data as BudgetHistoryRow);
}

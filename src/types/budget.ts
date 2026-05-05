export type UserStatus = "mahasiswa" | "bekerja" | "pengusaha";
export type UserPriority = "hemat" | "investasi" | "traveling" | "gaya_hidup";

export type SurveyInput = {
  amount: number;
  status: UserStatus;
  priority: UserPriority;
  notes: string;
};

export type AllocationCategory = {
  id: string;
  label: string;
  amount: number;
  percentage: number;
  color: string;
  icon: string;
  description: string;
};

export type AllocationResult = {
  total: number;
  reasoning: string;
  categories: AllocationCategory[];
};

export type SavedBudgetPlan = {
  id: string;
  userId: string;
  title: string;
  input: SurveyInput;
  result: AllocationResult;
  meta?: {
    source?: string;
    model?: string;
    generationId?: string;
    warning?: string;
  };
  createdAt: string;
};

import type {
  AllocationCategory,
  AllocationResult,
  SurveyInput,
  UserPriority,
  UserStatus
} from "@/types/budget";

const colors = {
  needs: "#0058be",
  wants: "#006c49",
  savings: "#994100",
  travel: "#7c3aed",
  target: "#c05400",
  buffer: "#0f766e",
  study: "#2170e4",
  invest: "#15803d",
  lifestyle: "#be123c",
  flexible: "#475569"
};

const statusLabel: Record<UserStatus, string> = {
  mahasiswa: "mahasiswa",
  bekerja: "first-jobber",
  pengusaha: "pengusaha"
};

const priorityLabel: Record<UserPriority, string> = {
  hemat: "hidup hemat",
  investasi: "investasi",
  traveling: "traveling",
  gaya_hidup: "gaya hidup"
};

type ContextCategoryDraft = {
  id: string;
  label: string;
  icon: string;
  color: string;
  description: string;
  weight: number;
};

function addUniqueCategory(categories: ContextCategoryDraft[], category: ContextCategoryDraft) {
  if (!categories.some((item) => item.id === category.id)) {
    categories.push(category);
  }
}

function getContextCategories(input: SurveyInput) {
  const notes = input.notes.toLowerCase();
  const categories: ContextCategoryDraft[] = [];

  if (input.priority === "traveling" || notes.includes("libur") || notes.includes("travel")) {
    addUniqueCategory(categories, {
      id: "travel",
      label: "Dana Traveling",
      icon: "Plane",
      color: colors.travel,
      description: "Cadangan khusus untuk tiket, akomodasi, dan biaya jalan.",
      weight: 1.3
    });
  }

  if (
    notes.includes("gadget") ||
    notes.includes("laptop") ||
    notes.includes("hp") ||
    notes.includes("sepatu") ||
    notes.includes("beli")
  ) {
    addUniqueCategory(categories, {
      id: "target",
      label: "Target Pembelian",
      icon: "ShoppingBag",
      color: colors.target,
      description: "Disisihkan untuk target belanja yang kamu tulis di catatan.",
      weight: 1.1
    });
  }

  if (input.status === "pengusaha") {
    addUniqueCategory(categories, {
      id: "business-buffer",
      label: "Buffer Usaha",
      icon: "BriefcaseBusiness",
      color: colors.buffer,
      description: "Ruang aman untuk biaya operasional dan penghasilan yang fluktuatif.",
      weight: 1.25
    });
  }

  if (input.status === "mahasiswa" || notes.includes("skripsi") || notes.includes("kuliah")) {
    addUniqueCategory(categories, {
      id: "study-support",
      label: "Support Kuliah",
      icon: "GraduationCap",
      color: colors.study,
      description: "Dana fleksibel untuk internet, kopi, transport, dan kebutuhan kampus.",
      weight: 0.9
    });
  }

  if (input.priority === "investasi") {
    addUniqueCategory(categories, {
      id: "growth-fund",
      label: "Investasi Bertumbuh",
      icon: "PiggyBank",
      color: colors.invest,
      description: "Porsi tambahan untuk instrumen investasi atau tabungan produktif.",
      weight: 1.15
    });
  }

  if (input.priority === "hemat") {
    addUniqueCategory(categories, {
      id: "safety-fund",
      label: "Dana Aman",
      icon: "ShieldCheck",
      color: colors.flexible,
      description: "Bantalan agar pengeluaran tidak mudah bocor saat ada kebutuhan mendadak.",
      weight: 0.85
    });
  }

  if (input.priority === "gaya_hidup" || notes.includes("cafe") || notes.includes("kopi") || notes.includes("ngopi")) {
    addUniqueCategory(categories, {
      id: "lifestyle",
      label: "Sosial & Lifestyle",
      icon: "Coffee",
      color: colors.lifestyle,
      description: "Ruang untuk bersosialisasi, cafe, dan hiburan yang tetap terkontrol.",
      weight: 0.9
    });
  }

  if (categories.length === 0) {
    categories.push({
      id: "special-plan",
      label: "Rencana Khusus",
      icon: "Sparkles",
      color: colors.flexible,
      description: "Dana kontekstual untuk hal yang paling relevan dengan profilmu.",
      weight: 1
    });
  }

  return categories.slice(0, 4);
}

function getPercentages(input: SurveyInput) {
  let needs = 50;
  let wants = 20;
  let savings = 20;
  let context = 10;

  if (input.status === "mahasiswa") {
    needs -= 4;
    wants += 3;
    context += 1;
  }

  if (input.status === "pengusaha") {
    needs -= 2;
    savings += 6;
    context -= 4;
  }

  if (input.priority === "hemat") {
    wants -= 8;
    savings += 8;
  }

  if (input.priority === "investasi") {
    wants -= 6;
    savings += 8;
    context -= 2;
  }

  if (input.priority === "traveling") {
    wants -= 3;
    savings -= 2;
    context += 5;
  }

  if (input.priority === "gaya_hidup") {
    wants += 8;
    savings -= 5;
    context -= 3;
  }

  return { needs, wants, savings, context };
}

function rebalanceForDynamicContext(
  percentages: ReturnType<typeof getPercentages>,
  contextCount: number
) {
  const adjusted = { ...percentages };
  const requiredContext = contextCount * 5;

  if (adjusted.context >= requiredContext) {
    return adjusted;
  }

  let needed = requiredContext - adjusted.context;
  const sources: Array<keyof Pick<typeof adjusted, "wants" | "savings" | "needs">> = ["wants", "savings", "needs"];
  const minimums = { wants: 8, savings: 10, needs: 36 };

  for (const source of sources) {
    const available = adjusted[source] - minimums[source];
    const taken = Math.min(Math.max(available, 0), needed);
    adjusted[source] -= taken;
    adjusted.context += taken;
    needed -= taken;
    if (needed <= 0) break;
  }

  return adjusted;
}

function splitContextPercentages(totalContext: number, contexts: ContextCategoryDraft[]) {
  const totalWeight = contexts.reduce((sum, category) => sum + category.weight, 0);
  let remaining = totalContext;

  return contexts.map((category, index) => {
    if (index === contexts.length - 1) {
      return Math.max(5, remaining);
    }

    const percentage = Math.max(5, Math.round((totalContext * category.weight) / totalWeight));
    remaining -= percentage;
    return percentage;
  });
}

function buildCategory(
  id: string,
  label: string,
  percentage: number,
  total: number,
  color: string,
  icon: string,
  description: string
): AllocationCategory {
  return {
    id,
    label,
    percentage,
    amount: Math.round((total * percentage) / 100),
    color,
    icon,
    description
  };
}

export function generateRecommendation(input: SurveyInput): AllocationResult {
  const contextDrafts = getContextCategories(input);
  const percentages = rebalanceForDynamicContext(getPercentages(input), contextDrafts.length);
  const contextPercentages = splitContextPercentages(percentages.context, contextDrafts);

  const categories = [
    buildCategory(
      "needs",
      "Kebutuhan Pokok",
      percentages.needs,
      input.amount,
      colors.needs,
      "ShoppingCart",
      "Makan, transport, tempat tinggal, pulsa, dan tagihan wajib."
    ),
    buildCategory(
      "wants",
      "Keinginan",
      percentages.wants,
      input.amount,
      colors.wants,
      "Coffee",
      "Ruang untuk bersosialisasi dan menikmati hidup tanpa rasa bersalah."
    ),
    buildCategory(
      "savings",
      "Tabungan",
      percentages.savings,
      input.amount,
      colors.savings,
      "PiggyBank",
      "Dana darurat, investasi awal, atau simpanan jangka menengah."
    ),
    ...contextDrafts.map((context, index) =>
      buildCategory(
        context.id,
        context.label,
        contextPercentages[index],
        input.amount,
        context.color,
        context.icon,
        context.description
      )
    )
  ];

  const percentageTotal = categories.reduce((sum, category) => sum + category.percentage, 0);
  categories[0].percentage += 100 - percentageTotal;

  const allocated = categories.reduce((sum, category) => sum + category.amount, 0);
  categories[0].amount += input.amount - allocated;

  const contextLabels = contextDrafts.map((category) => category.label).join(", ");

  return {
    total: input.amount,
    categories,
    reasoning: `Karena kamu ${statusLabel[input.status]} dengan prioritas ${priorityLabel[input.priority]}, alokasi ini menambah kategori kontekstual seperti ${contextLabels}. Catatan tambahan ikut membentuk jumlah kategori dan porsinya.`
  };
}

export function normalizeAllocations(categories: AllocationCategory[], total: number) {
  const normalized = categories.map((category) => ({
    ...category,
    amount: Math.round((total * category.percentage) / 100)
  }));
  const allocated = normalized.reduce((sum, category) => sum + category.amount, 0);
  normalized[0].amount += total - allocated;
  return normalized;
}

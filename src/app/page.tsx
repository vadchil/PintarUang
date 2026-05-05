"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  Coffee,
  Download,
  GraduationCap,
  Home,
  LogIn,
  Loader2,
  Minus,
  PiggyBank,
  Plane,
  Plus,
  RotateCcw,
  Save,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  ThumbsDown,
  ThumbsUp,
  Wallet,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { cn, formatRupiah, parseRupiah } from "@/lib/utils";
import { normalizeAllocations } from "@/lib/recommendation";
import type {
  AllocationCategory,
  AllocationResult,
  SavedBudgetPlan,
  SurveyInput,
  UserPriority,
  UserStatus
} from "@/types/budget";

type AppStage = "landing" | "loading" | "results";
type ToastTone = "success" | "info" | "error" | "loading";
type ToastState = { message: string; tone: ToastTone } | null;
type RecommendationMeta = {
  source: "openrouter" | "fallback" | "client-fallback";
  model?: string;
  generationId?: string;
  warning?: string;
};

type RecommendationApiResponse =
  | {
      ok: true;
      source: "openrouter" | "fallback";
      model?: string;
      generationId?: string;
      warning?: string;
      result: AllocationResult;
    }
  | {
      ok: false;
      error?: {
        code?: string;
        message?: string;
      };
    };

type HistoryApiResponse =
  | {
      ok: true;
      source: "supabase" | "not_configured";
      data: SavedBudgetPlan[] | SavedBudgetPlan;
    }
  | {
      ok: false;
      error?: {
        code?: string;
        message?: string;
      };
    };

const loadingMessages = [
  "Mengirim survey dengan aman...",
  "Menyiapkan rekomendasi cerdas...",
  "Merapikan kategori alokasi...",
  "Menyiapkan dashboard..."
];

const BudgetPieChart = dynamic(
  () => import("@/components/budget-pie-chart").then((module) => module.BudgetPieChart),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center rounded-lg bg-surface-container-low text-sm font-semibold text-on-surface-variant">
        Memuat grafik...
      </div>
    )
  }
);

const statusOptions: Array<{
  value: UserStatus;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    value: "mahasiswa",
    label: "Mahasiswa",
    description: "Uang saku, kampus, internet, dan kebutuhan sosial.",
    icon: GraduationCap
  },
  {
    value: "bekerja",
    label: "Bekerja",
    description: "Gaji bulanan, kos, transport, dan tabungan awal.",
    icon: BriefcaseBusiness
  },
  {
    value: "pengusaha",
    label: "Pengusaha",
    description: "Penghasilan dinamis dan buffer operasional.",
    icon: Store
  }
];

const priorityOptions: Array<{
  value: UserPriority;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    value: "hemat",
    label: "Hemat",
    description: "Tekan pengeluaran dan kuatkan dana aman.",
    icon: ShieldCheck
  },
  {
    value: "investasi",
    label: "Investasi",
    description: "Sediakan porsi lebih untuk bertumbuh.",
    icon: PiggyBank
  },
  {
    value: "traveling",
    label: "Traveling",
    description: "Siapkan target jalan tanpa mengganggu kebutuhan.",
    icon: Plane
  },
  {
    value: "gaya_hidup",
    label: "Gaya Hidup",
    description: "Tetap punya ruang untuk hiburan dan sosial.",
    icon: Coffee
  }
];

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  ShoppingCart,
  Coffee,
  PiggyBank,
  Plane,
  GraduationCap,
  BriefcaseBusiness,
  Sparkles,
  ShoppingBag,
  ShieldCheck
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function getPlanHighlight(result: AllocationResult) {
  return result.categories.reduce((largest, category) => (category.amount > largest.amount ? category : largest), result.categories[0]);
}

function getClientUserId() {
  const key = "pintaruang:user-id";
  const existing = window.localStorage.getItem(key);

  if (existing) {
    return existing;
  }

  const id = `user_${crypto.randomUUID().replace(/-/g, "")}`;
  window.localStorage.setItem(key, id);
  return id;
}

function getLocalHistory() {
  try {
    return JSON.parse(window.localStorage.getItem("pintaruang:history") || "[]") as SavedBudgetPlan[];
  } catch {
    return [];
  }
}

function setLocalHistory(items: SavedBudgetPlan[]) {
  window.localStorage.setItem("pintaruang:history", JSON.stringify(items.slice(0, 20)));
}

function getRecommendationSourceLabel(source?: RecommendationMeta["source"] | string) {
  if (source === "openrouter") {
    return "Rekomendasi AI";
  }

  if (source === "fallback") {
    return "Rekomendasi cadangan";
  }

  if (source === "client-fallback") {
    return "Rekomendasi perangkat";
  }

  if (source === "local") {
    return "Tersimpan lokal";
  }

  return "Tersimpan";
}

function MobileBottomNav({
  variant,
  onHome,
  onHistory,
  onInsight,
  onLogin
}: {
  variant: "landing" | "results";
  onHome?: () => void;
  onHistory?: () => void;
  onInsight?: () => void;
  onLogin?: () => void;
}) {
  const [isVisible, setIsVisible] = useState(false);
  const items = [
    { label: "Home", icon: Home, active: variant === "landing", onClick: onHome },
    { label: "History", icon: PiggyBank, active: false, onClick: onHistory },
    { label: "Insight", icon: Sparkles, active: variant === "results", onClick: onInsight },
    { label: "Login", icon: LogIn, active: false, onClick: onLogin }
  ];

  useEffect(() => {
    const updateVisibility = () => {
      setIsVisible(window.scrollY > 28);
    };

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  return (
    <motion.nav
      initial={false}
      animate={{
        opacity: isVisible ? 1 : 0,
        y: isVisible ? 0 : 24,
        pointerEvents: isVisible ? "auto" : "none"
      }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="fixed inset-x-4 bottom-4 z-40 mx-auto grid h-[68px] max-w-sm grid-cols-4 items-center rounded-full border border-surface-container-high bg-white/90 px-3 shadow-[0_12px_36px_rgba(25,27,35,0.16)] backdrop-blur-xl md:hidden"
    >
      {items.map((item) => (
        <MobileBottomNavItem key={item.label} item={item} />
      ))}
    </motion.nav>
  );
}

function MobileBottomNavItem({
  item
}: {
  item: {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    active: boolean;
    onClick?: () => void;
  };
}) {
  return (
    <button
      type="button"
      onClick={item.onClick}
      className={cn(
        "mx-auto flex h-12 w-[68px] items-center justify-center rounded-full text-[11px] font-bold transition-all active:scale-95",
        item.active
          ? "bg-primary text-on-primary shadow-primary-soft"
          : "text-outline hover:bg-surface-container-low hover:text-on-surface-variant"
      )}
      aria-label={item.label}
    >
      <span className="flex min-w-0 flex-col items-center gap-0.5">
        <item.icon className="h-5 w-5" />
        <span className="max-w-[58px] truncate">{item.label}</span>
      </span>
    </button>
  );
}

function redistributePercentages(categories: AllocationCategory[], targetId: string, nextValue: number, total: number) {
  const target = categories.find((category) => category.id === targetId);
  if (!target) {
    return categories;
  }

  const nextPercentage = clamp(Math.round(nextValue), 5, 80);
  const diff = nextPercentage - target.percentage;
  if (diff === 0) {
    return categories;
  }

  const updated = categories.map((category) => ({ ...category }));
  const targetCategory = updated.find((category) => category.id === targetId);
  if (!targetCategory) {
    return categories;
  }

  if (diff > 0) {
    let remaining = diff;
    const donors = updated
      .filter((category) => category.id !== targetId)
      .sort((a, b) => b.percentage - a.percentage);

    for (const donor of donors) {
      const available = donor.percentage - 5;
      const taken = Math.min(available, remaining);
      donor.percentage -= taken;
      remaining -= taken;
      if (remaining <= 0) break;
    }

    targetCategory.percentage += diff - remaining;
  } else {
    let remaining = Math.abs(diff);
    const receivers = updated
      .filter((category) => category.id !== targetId)
      .sort((a, b) => a.percentage - b.percentage);

    for (const receiver of receivers) {
      const available = 80 - receiver.percentage;
      const given = Math.min(available, remaining);
      receiver.percentage += given;
      remaining -= given;
      if (remaining <= 0) break;
    }

    targetCategory.percentage -= Math.abs(diff) - remaining;
  }

  return normalizeAllocations(updated, total);
}

function LandingScreen({
  amountText,
  error,
  onAmountChange,
  onStart,
  onHistory,
  onInsight,
  onLogin
}: {
  amountText: string;
  error: string;
  onAmountChange: (value: string) => void;
  onStart: () => void;
  onHistory: () => void;
  onInsight: () => void;
  onLogin: () => void;
}) {
  const digitCount = amountText.replace(/\D/g, "").length;
  const inputFontSize = digitCount > 18 ? "20px" : digitCount > 14 ? "24px" : digitCount > 10 ? "30px" : undefined;

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-background px-5 pb-28 pt-4 text-on-background md:pb-4">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-28 h-[560px] w-[560px] -translate-x-1/2 rounded-full bg-primary-container/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-secondary-container/20 blur-3xl" />
      </div>

      <header className="relative z-10 flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-on-primary shadow-primary-soft">
            <Wallet className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold text-primary">PintarUang</span>
        </div>
      </header>

      <section className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(360px,480px)]">
        <div className="order-2 hidden min-h-[520px] rounded-xl border border-surface-container-high bg-surface-container-lowest p-6 shadow-ambient lg:block">
          <div className="grid h-full grid-rows-[1fr_auto] overflow-hidden rounded-lg bg-surface-container-low">
            <div className="relative flex items-center justify-center">
              <div className="absolute h-64 w-64 rounded-full bg-primary-fixed blur-2xl" />
              <div className="relative grid h-72 w-72 place-items-center rounded-full bg-white shadow-ambient">
                <div className="absolute h-52 w-52 rounded-full border-[18px] border-primary-fixed-dim" />
                <div className="absolute h-40 w-40 rounded-full border-[18px] border-secondary-container" />
                <div className="absolute h-28 w-28 rounded-full border-[18px] border-tertiary-fixed" />
                <Sparkles className="relative h-14 w-14 text-primary" />
              </div>
              <div className="absolute left-12 top-14 rounded-lg bg-white p-4 shadow-ambient">
                <p className="text-xs font-semibold text-on-surface-variant">Tabungan</p>
                <p className="tabular-nums text-lg font-bold text-secondary">+24%</p>
              </div>
              <div className="absolute bottom-16 right-10 rounded-lg bg-white p-4 shadow-ambient">
                <p className="text-xs font-semibold text-on-surface-variant">Budget aman</p>
                <p className="tabular-nums text-lg font-bold text-primary">4 kategori</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 p-4">
              {["Kebutuhan", "Keinginan", "Tujuan"].map((label, index) => (
                <div key={label} className="rounded-md bg-white p-3">
                  <div className="mb-3 h-2 rounded-full bg-surface-container-high" />
                  <div
                    className="h-2 rounded-full"
                    style={{
                      width: `${72 - index * 14}%`,
                      backgroundColor: ["#0058be", "#006c49", "#994100"][index]
                    }}
                  />
                  <p className="mt-3 text-xs font-semibold text-on-surface-variant">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="order-1 mx-auto flex w-full max-w-xl flex-col items-center text-center lg:items-start lg:text-left">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-secondary-container/25 px-3 py-2 text-sm font-semibold text-secondary">
            <Sparkles className="h-4 w-4" />
            AI budgeting personal
          </div>
          <h1 className="text-[32px] font-bold leading-tight text-on-surface sm:text-[44px]">
            Berapa budgetmu hari ini?
          </h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-on-surface-variant sm:text-lg">
            Masukkan nominal, jawab tiga pertanyaan singkat, lalu lihat alokasi dana yang lebih cocok dengan hidupmu.
          </p>

          <Card className="mt-8 w-full rounded-xl p-5 sm:p-7">
            <label className="mb-3 block text-left text-sm font-semibold text-on-surface-variant" htmlFor="amount">
              Nominal budget
            </label>
            <div className="group relative">
              <span className="absolute left-5 top-1/2 -translate-y-1/2 text-lg font-bold text-on-surface-variant group-focus-within:text-primary">
                IDR
              </span>
              <input
                id="amount"
                inputMode="numeric"
                value={amountText}
                onChange={(event) => onAmountChange(event.target.value)}
                placeholder="0"
                style={{ fontSize: inputFontSize }}
                className="w-full min-w-0 rounded-lg border-2 border-surface-container-high bg-surface-container-low py-5 pl-20 pr-14 text-right text-[36px] font-extrabold leading-none tracking-normal text-on-surface shadow-inner transition-colors placeholder:text-outline-variant focus:border-primary focus:outline-none sm:text-[48px]"
              />
              <Wallet className="absolute right-5 top-1/2 h-7 w-7 -translate-y-1/2 text-outline group-focus-within:text-primary" />
            </div>
            {error ? <p className="mt-3 text-left text-sm font-semibold text-error">{error}</p> : null}
            <Button className="mt-5 h-14 w-full rounded-lg" onClick={onStart}>
              Mulai Alokasi
              <ArrowRight className="h-5 w-5" />
            </Button>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container/20 px-3 py-1.5 text-xs font-semibold text-secondary">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Powered
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-3 py-1.5 text-xs font-semibold text-on-surface-variant">
                <ShieldCheck className="h-3.5 w-3.5" />
                Aman tersimpan
              </span>
            </div>
          </Card>
        </div>
      </section>

      <MobileBottomNav variant="landing" onHistory={onHistory} onInsight={onInsight} onLogin={onLogin} />
    </main>
  );
}

function SelectCard({
  selected,
  label,
  description,
  icon: Icon,
  onClick
}: {
  selected: boolean;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative flex h-full min-h-[132px] flex-col items-center justify-center rounded-lg border p-4 text-center transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:bg-surface-container-low sm:min-h-[154px] sm:p-5",
        selected
          ? "border-2 border-primary bg-primary-fixed/30 shadow-ambient"
          : "border-outline-variant bg-surface"
      )}
    >
      <span
        className={cn(
          "mb-4 flex h-14 w-14 items-center justify-center rounded-full",
          selected ? "bg-primary/10 text-primary" : "bg-surface-container-high text-on-surface-variant"
        )}
      >
        <Icon className="h-7 w-7" />
      </span>
      <span className="text-sm font-bold text-on-surface">{label}</span>
      <span className="mt-2 text-xs leading-5 text-on-surface-variant">{description}</span>
      {selected ? (
        <span className="absolute right-3 top-3 text-primary">
          <Check className="h-5 w-5" />
        </span>
      ) : null}
    </button>
  );
}

function WizardDialog({
  open,
  amount,
  onClose,
  onComplete
}: {
  open: boolean;
  amount: number;
  onClose: () => void;
  onComplete: (input: SurveyInput) => void | Promise<void>;
}) {
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<UserStatus>("mahasiswa");
  const [priority, setPriority] = useState<UserPriority>("traveling");
  const [notes, setNotes] = useState("");

  const progress = ((step + 1) / 3) * 100;
  const stepLabel = ["Profil", "Prioritas", "Konteks"][step];

  function handleNext() {
    if (step < 2) {
      setStep((current) => current + 1);
      return;
    }

    onComplete({
      amount,
      status,
      priority,
      notes
    });
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
      <DialogContent className="overflow-hidden">
        <DialogTitle className="sr-only">Survey PintarUang</DialogTitle>
        <DialogDescription className="sr-only">
          Jawab tiga langkah singkat untuk membuat rekomendasi alokasi dana.
        </DialogDescription>
        <div className="flex max-h-[calc(100dvh-24px)] flex-col sm:max-h-[calc(100dvh-48px)]">
          <div className="shrink-0 p-5 pb-4 sm:p-8 sm:pb-5">
            <div className="mb-3 flex min-h-9 items-center justify-between pr-12 sm:pr-14">
              <span className="text-sm font-bold text-primary">Langkah {step + 1} dari 3</span>
              <span className="text-sm font-semibold text-on-surface-variant">{stepLabel}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
              <motion.div
                className="h-full rounded-full bg-primary"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-8 sm:py-5">
            <AnimatePresence mode="wait">
              {step === 0 ? (
                <motion.section
                  key="status"
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.2 }}
                >
                  <h2 className="text-2xl font-semibold text-on-surface">Ceritakan sedikit tentang dirimu</h2>
                  <p className="mt-2 text-base leading-7 text-on-surface-variant">
                    Pilih status yang paling sesuai agar rekomendasi terasa personal.
                  </p>
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:mt-7 sm:grid-cols-3 sm:gap-4">
                    {statusOptions.map((option) => (
                      <SelectCard
                        key={option.value}
                        selected={status === option.value}
                        label={option.label}
                        description={option.description}
                        icon={option.icon}
                        onClick={() => setStatus(option.value)}
                      />
                    ))}
                  </div>
                </motion.section>
              ) : null}

              {step === 1 ? (
                <motion.section
                  key="priority"
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.2 }}
                >
                  <h2 className="text-2xl font-semibold text-on-surface">Apa prioritas bulan ini?</h2>
                  <p className="mt-2 text-base leading-7 text-on-surface-variant">
                    AI akan menggeser porsi budget berdasarkan tujuan paling penting.
                  </p>
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:mt-7 sm:grid-cols-2 sm:gap-4">
                    {priorityOptions.map((option) => (
                      <SelectCard
                        key={option.value}
                        selected={priority === option.value}
                        label={option.label}
                        description={option.description}
                        icon={option.icon}
                        onClick={() => setPriority(option.value)}
                      />
                    ))}
                  </div>
                </motion.section>
              ) : null}

              {step === 2 ? (
                <motion.section
                  key="notes"
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.2 }}
                >
                  <h2 className="text-2xl font-semibold text-on-surface">Ada konteks tambahan?</h2>
                  <p className="mt-2 text-base leading-7 text-on-surface-variant">
                    Tulis rencana, tekanan bulan ini, atau hal kecil yang perlu ikut dihitung.
                  </p>
                  <textarea
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Contoh: bulan depan mau beli sepatu, sering kerja dari cafe, atau ada target liburan."
                    className="mt-7 min-h-40 w-full resize-none rounded-lg border border-outline-variant bg-surface-container-low p-4 text-base leading-7 text-on-surface transition-colors placeholder:text-outline focus:border-primary focus:outline-none"
                  />
                </motion.section>
              ) : null}
            </AnimatePresence>
          </div>

          <div className="shrink-0 flex items-center justify-between border-t border-outline-variant/30 bg-surface-container-lowest p-5 sm:px-8">
            <Button
              type="button"
              variant="ghost"
              className="h-11 rounded-md px-3 text-xs sm:h-12 sm:px-5 sm:text-sm"
              disabled={step === 0}
              onClick={() => setStep((current) => Math.max(0, current - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali
            </Button>
            <Button
              type="button"
              onClick={handleNext}
              className="h-11 rounded-md px-3 text-xs sm:h-12 sm:px-5 sm:text-sm"
            >
              {step === 2 ? (
                <>
                  <span className="sm:hidden">Rekomendasi</span>
                  <span className="hidden sm:inline">Minta Rekomendasi AI</span>
                </>
              ) : (
                "Lanjut"
              )}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LoadingScreen() {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setMessageIndex((current) => Math.min(current + 1, loadingMessages.length - 1));
    }, 850);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-5 text-on-background">
      <div className="absolute inset-0 opacity-70">
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-fixed blur-3xl" />
        <div className="absolute bottom-10 right-10 h-64 w-64 rounded-full bg-secondary-container/40 blur-3xl" />
      </div>
      <section className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        <div className="relative mb-8 flex h-32 w-32 items-center justify-center">
          <div className="animate-pulse-ring absolute inset-0 rounded-full bg-primary-container/30" />
          <div className="animate-pulse-ring absolute inset-4 rounded-full bg-primary-container/40 [animation-delay:0.45s]" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-surface-container-high bg-white shadow-primary-soft">
            <Sparkles className="h-10 w-10 animate-pulse text-primary" />
          </div>
        </div>
        <h1 className="text-[32px] font-bold leading-tight text-on-surface">Menyusun Strategimu...</h1>
        <p className="mt-3 text-lg leading-8 text-on-surface-variant">{loadingMessages[messageIndex]}</p>
        <div className="relative mt-8 h-2 w-full max-w-64 overflow-hidden rounded-full bg-surface-container-high shadow-inner">
          <div className="animate-progress-slide absolute inset-y-0 h-full w-1/2 rounded-full bg-gradient-to-r from-primary-fixed to-primary" />
        </div>
        <div className="mt-8 grid w-full max-w-xs gap-2">
          {loadingMessages.map((message, index) => (
            <div
              key={message}
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-semibold transition-colors",
                index <= messageIndex
                  ? "bg-primary-fixed text-on-primary-fixed-variant"
                  : "bg-surface-container text-outline"
              )}
            >
              {index < messageIndex ? <Check className="h-4 w-4" /> : <Loader2 className={cn("h-4 w-4", index === messageIndex && "animate-spin")} />}
              {message}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

function ResultsDashboard({
  result,
  recommendationMeta,
  onCategoriesChange,
  onReset,
  onNewPlan,
  onSave,
  isSaving,
  onHistory,
  showToast
}: {
  result: AllocationResult;
  recommendationMeta: RecommendationMeta | null;
  onCategoriesChange: (categories: AllocationCategory[]) => void;
  onReset: () => void;
  onNewPlan: () => void;
  onSave: () => void | Promise<void>;
  isSaving: boolean;
  onHistory: () => void | Promise<void>;
  showToast: (message: string, tone?: ToastTone) => void;
}) {
  const dashboardRef = useRef<HTMLDivElement>(null);

  const totalAllocated = useMemo(
    () => result.categories.reduce((sum, category) => sum + category.amount, 0),
    [result.categories]
  );
  const planHighlight = getPlanHighlight(result);

  function adjustCategory(categoryId: string, nextValue: number) {
    onCategoriesChange(redistributePercentages(result.categories, categoryId, nextValue, result.total));
  }

  const validationLabel = getRecommendationSourceLabel(recommendationMeta?.source);

  function handleInsightNav() {
    document.getElementById("ai-insight")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  async function handleShare() {
    const summary = `Rencana PintarUang: ${result.categories
      .map((category) => `${category.label} ${category.percentage}%`)
      .join(", ")}.`;

    if (navigator.share) {
      await navigator.share({
        title: "Rencana Anggaran PintarUang",
        text: summary
      });
      return;
    }

    await navigator.clipboard.writeText(summary);
    showToast("Ringkasan disalin ke clipboard.", "info");
  }

  async function handleDownload() {
    if (!dashboardRef.current) return;

    try {
      showToast("Menyiapkan gambar rencana...", "loading");
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(dashboardRef.current, {
        cacheBust: true,
        backgroundColor: "#f9f9ff"
      });
      const link = document.createElement("a");
      link.download = "rencana-pintaruang.png";
      link.href = dataUrl;
      link.click();
      showToast("Gambar rencana berhasil dibuat.");
    } catch {
      showToast("Download gagal. Coba ulang beberapa saat lagi.", "error");
    }
  }

  return (
    <main className="min-h-screen bg-background pb-36 text-on-background md:pb-0">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-center border-b border-surface-container-high bg-white/92 px-5 shadow-sm backdrop-blur md:px-8">
        <div className="absolute left-8 hidden items-center gap-3 md:flex">
          <span className="rounded-full bg-primary-fixed px-3 py-1.5 text-xs font-bold text-on-primary-fixed-variant">
            {recommendationMeta?.source === "openrouter" ? "AI aktif" : "Rekomendasi cadangan"}
          </span>
          <span className="text-xs font-semibold text-on-surface-variant">
            {result.categories.length} kategori
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-on-primary shadow-primary-soft">
            <Wallet className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold text-primary">PintarUang</span>
        </div>
        <nav className="absolute right-8 hidden items-center gap-2 md:flex">
          <Button variant="ghost" size="sm" onClick={onNewPlan}>
            <Home className="h-4 w-4" />
            Home
          </Button>
          <Button variant="ghost" size="sm" onClick={onHistory}>
            <PiggyBank className="h-4 w-4" />
            History
          </Button>
          <Button variant="secondary" size="sm" onClick={handleInsightNav}>
            <Sparkles className="h-4 w-4" />
            Insights
          </Button>
        </nav>
      </header>

      <div ref={dashboardRef} className="mx-auto max-w-7xl px-5 py-8 md:px-10">
        <section className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-primary-fixed px-3 py-1.5 text-sm font-bold text-on-primary-fixed-variant">
              <BadgeCheck className="h-4 w-4" />
              {validationLabel}
            </p>
            <h1 className="text-[32px] font-bold leading-tight text-on-surface">Rencana Anggaranmu</h1>
            <p className="mt-2 max-w-2xl text-base leading-7 text-on-surface-variant">
              Berdasarkan profil dan prioritasmu, PintarUang menyusun alokasi dana yang bisa kamu ubah sesuai rasa.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <Button variant="secondary" onClick={handleShare}>
              <Share2 className="h-4 w-4" />
              Share
            </Button>
            <Button variant="secondary" onClick={handleDownload}>
              <Download className="h-4 w-4" />
              Download
            </Button>
            <Button onClick={onSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isSaving ? "Menyimpan" : "Simpan"}
            </Button>
          </div>
        </section>

        <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card className="rounded-lg p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">Kategori aktif</p>
            <p className="mt-2 text-2xl font-bold text-on-surface">{result.categories.length}</p>
          </Card>
          <Card className="rounded-lg p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">Porsi terbesar</p>
            <p className="mt-2 truncate text-lg font-bold text-primary">{planHighlight.label}</p>
            <p className="mt-1 tabular-nums text-sm font-semibold text-on-surface-variant">{planHighlight.percentage}%</p>
          </Card>
          <Card className="rounded-lg p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">Status total</p>
            <p className="mt-2 text-lg font-bold text-secondary">
              {totalAllocated === result.total ? "Seimbang" : "Perlu cek"}
            </p>
            <p className="mt-1 tabular-nums text-sm font-semibold text-on-surface-variant">
              {formatRupiah(totalAllocated)}
            </p>
          </Card>
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <Card className="relative overflow-hidden rounded-xl p-6">
              <div className="absolute right-0 top-0 h-64 w-64 translate-x-1/3 -translate-y-1/2 rounded-full bg-primary-container/10 blur-3xl" />
              <div className="relative z-10">
                <p className="text-sm font-bold uppercase tracking-wide text-on-surface-variant">
                  Total anggaran bulan ini
                </p>
                <p className="mt-3 tabular-nums text-[34px] font-bold leading-tight text-primary sm:text-[42px]">
                  {formatRupiah(result.total)}
                </p>
                <div className="mt-5 h-2 overflow-hidden rounded-full bg-surface-container-highest">
                  <div className="h-full rounded-full bg-primary" style={{ width: "100%" }} />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-on-surface-variant">
                  <span>Total teralokasi: {formatRupiah(totalAllocated)}</span>
                  <span className="inline-flex items-center gap-1 text-secondary">
                    <BadgeCheck className="h-4 w-4" />
                    Siap dipakai
                  </span>
                </div>
              </div>
            </Card>

            <Card className="rounded-xl p-6">
              <h2 className="text-2xl font-semibold text-on-surface">Alokasi Dana</h2>
              <div className="mt-6 grid items-center gap-6 md:grid-cols-[minmax(240px,1fr)_minmax(220px,0.9fr)]">
                <div className="h-[280px] min-w-0">
                  <BudgetPieChart categories={result.categories} />
                </div>
                <div className="space-y-3">
                  {result.categories.map((category) => {
                    const Icon = iconMap[category.icon] ?? Sparkles;
                    return (
                      <div key={category.id} className="flex items-center gap-3 rounded-md bg-surface-container-low p-3">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: category.color }}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-on-surface">{category.label}</p>
                          <p className="tabular-nums text-xs font-semibold text-on-surface-variant">
                            {category.percentage}% · {formatRupiah(category.amount)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          </div>

          <div className="flex flex-col gap-6 lg:col-span-5">
            <Card id="ai-insight" className="scroll-mt-24 overflow-hidden rounded-xl border-primary-fixed-dim bg-primary-fixed/30 p-6">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary shadow-primary-soft">
                  <Sparkles className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-on-surface">Rekomendasi AI</h2>
                  {recommendationMeta?.model ? (
                    <p className="mt-1 text-xs font-semibold text-primary">{recommendationMeta.model}</p>
                  ) : null}
                  <p className="mt-2 text-base leading-7 text-on-surface-variant">{result.reasoning}</p>
                  {recommendationMeta?.warning ? (
                    <p className="mt-2 rounded-md bg-surface-container-low px-3 py-2 text-xs font-semibold text-on-surface-variant">
                      {recommendationMeta.warning}
                    </p>
                  ) : null}
                  <div className="mt-4 flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => showToast("Feedback positif dicatat.")}>
                      <ThumbsUp className="h-4 w-4" />
                      Cocok
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => showToast("Feedback dicatat untuk iterasi.")}>
                      <ThumbsDown className="h-4 w-4" />
                      Kurang
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="rounded-xl p-6">
              <div className="mb-6 flex items-center justify-between gap-4">
                <h2 className="text-2xl font-semibold text-on-surface">Sesuaikan Alokasi</h2>
                <Button variant="ghost" size="sm" onClick={onReset}>
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </Button>
              </div>
              <div className="space-y-6">
                {result.categories.map((category) => {
                  const Icon = iconMap[category.icon] ?? Sparkles;
                  return (
                    <div key={category.id} className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
                            style={{ backgroundColor: category.color }}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-on-surface">{category.label}</p>
                            <p className="line-clamp-2 text-xs leading-5 text-on-surface-variant">
                              {category.description}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="tabular-nums text-sm font-bold text-on-surface">
                            {formatRupiah(category.amount)}
                          </p>
                          <p className="tabular-nums text-xs font-semibold text-on-surface-variant">
                            {category.percentage}%
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Button
                          variant="secondary"
                          size="icon"
                          aria-label={`Kurangi ${category.label}`}
                          onClick={() => adjustCategory(category.id, category.percentage - 5)}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <Slider
                          value={[category.percentage]}
                          min={5}
                          max={80}
                          step={1}
                          color={category.color}
                          onValueChange={([value]) => adjustCategory(category.id, value)}
                        />
                        <Button
                          variant="secondary"
                          size="icon"
                          aria-label={`Tambah ${category.label}`}
                          onClick={() => adjustCategory(category.id, category.percentage + 5)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-6 border-t border-outline-variant/30 pt-5">
                <Button variant="outline" className="w-full" onClick={onNewPlan}>
                  Buat rencana baru
                </Button>
              </div>
            </Card>
          </div>
        </section>
      </div>

      <MobileBottomNav
        variant="results"
        onHome={onNewPlan}
        onHistory={onHistory}
        onInsight={handleInsightNav}
        onLogin={() => showToast("Login belum tersedia untuk versi ini.", "info")}
      />
    </main>
  );
}

function Toast({ toast }: { toast: ToastState }) {
  const Icon = toast?.tone === "success"
    ? Check
    : toast?.tone === "error"
      ? AlertCircle
      : toast?.tone === "loading"
        ? Loader2
        : Sparkles;

  return (
    <AnimatePresence>
      {toast ? (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          className={cn(
            "fixed bottom-24 left-4 right-4 z-[80] flex w-auto max-w-none items-start gap-3 rounded-xl border px-4 py-3 text-sm font-bold shadow-[0_18px_48px_rgba(25,27,35,0.18)] backdrop-blur md:bottom-6 md:left-auto md:right-6 md:w-auto md:min-w-80 md:max-w-sm",
            toast.tone === "success"
              ? "border-secondary/20 bg-secondary text-on-secondary"
              : toast.tone === "error"
                ? "border-error/20 bg-error text-on-error"
                : "border-surface-container-high bg-inverse-surface text-inverse-on-surface"
          )}
        >
          <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", toast.tone === "loading" && "animate-spin")} />
          <span className="min-w-0 leading-5">{toast.message}</span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function HistoryDialog({
  open,
  items,
  isLoading,
  onOpenChange,
  onSelect
}: {
  open: boolean;
  items: SavedBudgetPlan[];
  isLoading: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (plan: SavedBudgetPlan) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden" showCloseButton={false}>
        <div className="flex max-h-[calc(100dvh-24px)] flex-col sm:max-h-[calc(100dvh-48px)]">
          <div className="shrink-0 border-b border-outline-variant/30 p-5 sm:p-8">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <DialogTitle>History Anggaran</DialogTitle>
                <DialogDescription>
                  Buka kembali rencana yang pernah kamu simpan.
                </DialogDescription>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="rounded-full bg-primary-fixed px-3 py-1 text-xs font-bold text-on-primary-fixed-variant">
                  {items.length} item
                </span>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container"
                  aria-label="Tutup history"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
            {isLoading ? (
              <div className="flex items-center justify-center gap-3 rounded-lg bg-surface-container-low p-6 text-sm font-semibold text-on-surface-variant">
                <Loader2 className="h-5 w-5 animate-spin" />
                Memuat history...
              </div>
            ) : null}

            {!isLoading && items.length === 0 ? (
              <div className="rounded-lg bg-surface-container-low p-6 text-center">
                <PiggyBank className="mx-auto h-8 w-8 text-primary" />
                <p className="mt-3 text-sm font-bold text-on-surface">Belum ada history</p>
                <p className="mt-1 text-sm leading-6 text-on-surface-variant">
                  Simpan rencana anggaran pertama kamu dari dashboard hasil.
                </p>
              </div>
            ) : null}

            <div className="space-y-3">
              {items.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => onSelect(plan)}
                  className="w-full rounded-lg border border-surface-container-high bg-surface-container-lowest p-4 text-left shadow-ambient transition-all hover:-translate-y-0.5 hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-on-surface">{plan.title}</p>
                      <p className="mt-1 text-xs font-semibold text-on-surface-variant">
                        {new Date(plan.createdAt).toLocaleString("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short"
                        })}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="tabular-nums text-sm font-bold text-primary">
                        {formatRupiah(plan.result.total)}
                      </p>
                      <span className="mt-1 inline-flex rounded-full bg-surface-container-high px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-on-surface-variant">
                        {getRecommendationSourceLabel(plan.meta?.source ?? (plan.id.startsWith("local_") ? "local" : "saved"))}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-2 text-xs leading-5 text-on-surface-variant">
                    {plan.result.categories.map((category) => `${category.label} ${category.percentage}%`).join(", ")}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function HomePage() {
  const [amountText, setAmountText] = useState("");
  const [amountError, setAmountError] = useState("");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardKey, setWizardKey] = useState(0);
  const [stage, setStage] = useState<AppStage>("landing");
  const [result, setResult] = useState<AllocationResult | null>(null);
  const [originalCategories, setOriginalCategories] = useState<AllocationCategory[]>([]);
  const [recommendationMeta, setRecommendationMeta] = useState<RecommendationMeta | null>(null);
  const [lastInput, setLastInput] = useState<SurveyInput | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyItems, setHistoryItems] = useState<SavedBudgetPlan[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const toastTimerRef = useRef<number | null>(null);

  const amount = parseRupiah(amountText);

  function showToast(message: string, tone: ToastTone = "success") {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }

    setToast({ message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, tone === "loading" ? 5000 : 3000);
  }

  function handleAmountChange(value: string) {
    const parsed = parseRupiah(value);
    setAmountText(parsed ? formatRupiah(parsed).replace("Rp", "").trim() : "");
    setAmountError("");
  }

  function handleStart() {
    if (!amount || amount < 10000) {
      setAmountError("Masukkan nominal minimal Rp10.000 agar alokasi bisa dihitung.");
      return;
    }
    setWizardKey((current) => current + 1);
    setWizardOpen(true);
  }

  async function requestRecommendation(input: SurveyInput) {
    const response = await fetch("/api/recommendations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });

    const payload = (await response.json()) as RecommendationApiResponse;

    if (!response.ok || !payload.ok) {
      throw new Error(payload.ok === false ? payload.error?.message ?? "Rekomendasi belum bisa dibuat." : "Rekomendasi belum bisa dibuat.");
    }

    return payload;
  }

  async function handleComplete(input: SurveyInput) {
    setWizardOpen(false);
    setStage("loading");
    setLastInput(input);

    try {
      const [api] = await Promise.all([requestRecommendation(input), wait(900)]);
      const recommendation = api.result;
      setResult(recommendation);
      setOriginalCategories(recommendation.categories.map((category) => ({ ...category })));
      setRecommendationMeta({
        source: api.source,
        model: api.model,
        generationId: api.generationId,
        warning: api.warning
      });
      setStage("results");
      if (api.source === "fallback") {
        showToast("Rekomendasi cadangan digunakan.", "info");
      }
    } catch (error) {
      await wait(500);
      const message = error instanceof Error ? error.message : "Layanan rekomendasi belum tersedia.";

      setResult(null);
      setOriginalCategories([]);
      setRecommendationMeta(null);
      setLastInput(null);
      setStage("landing");
      showToast(message, "error");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function resetAllocations() {
    if (!result) return;
    setResult({
      ...result,
      categories: originalCategories.map((category) => ({ ...category }))
    });
    showToast("Alokasi kembali ke rekomendasi awal.");
  }

  function updateCategories(categories: AllocationCategory[]) {
    if (!result) return;
    setResult({
      ...result,
      categories
    });
  }

  function startNewPlan() {
    setStage("landing");
    setResult(null);
    setOriginalCategories([]);
    setRecommendationMeta(null);
    setLastInput(null);
    setAmountText("");
    setAmountError("");
    setWizardKey((current) => current + 1);
    setWizardOpen(false);
    setHistoryOpen(false);
    setToast(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openInsightFromLanding() {
    if (!result) {
      showToast("Buat rencana dulu untuk melihat insight.", "info");
      return;
    }

    setStage("results");
    window.setTimeout(() => {
      document.getElementById("ai-insight")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }, 50);
  }

  async function loadHistory() {
    setHistoryOpen(true);
    setHistoryItems(getLocalHistory());
    setHistoryLoading(true);

    try {
      const response = await fetch("/api/history", {
        headers: {
          "x-pintaruang-user-id": getClientUserId()
        }
      });
      const payload = (await response.json()) as HistoryApiResponse;

      if (!response.ok || !payload.ok || !Array.isArray(payload.data)) {
        throw new Error(payload.ok === false ? payload.error?.message ?? "Gagal memuat history." : "Gagal memuat history.");
      }

      const localItems = getLocalHistory();
      const combined = [...payload.data, ...localItems]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 20);

      setHistoryItems(combined);
    } catch {
      setHistoryItems(getLocalHistory());
      showToast("History online belum tersedia, memakai data perangkat ini.", "info");
    } finally {
      setHistoryLoading(false);
    }
  }

  async function saveCurrentPlan() {
    if (isSaving) {
      return;
    }

    if (!result || !lastInput) {
      showToast("Belum ada rencana untuk disimpan.", "info");
      return;
    }

    setIsSaving(true);

    const draft: SavedBudgetPlan = {
      id: `local_${crypto.randomUUID()}`,
      userId: getClientUserId(),
      title: `Rencana ${formatRupiah(result.total)}`,
      input: lastInput,
      result,
      meta: recommendationMeta ?? undefined,
      createdAt: new Date().toISOString()
    };

    try {
      const response = await fetch("/api/history", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-pintaruang-user-id": draft.userId
        },
        body: JSON.stringify({
          title: draft.title,
          input: draft.input,
          result: draft.result,
          meta: draft.meta
        })
      });
      const payload = (await response.json()) as HistoryApiResponse;

      if (!response.ok || !payload.ok || Array.isArray(payload.data)) {
        throw new Error(payload.ok === false ? payload.error?.message ?? "Gagal menyimpan rencana." : "Gagal menyimpan rencana.");
      }

      const savedPlan = payload.data;
      setHistoryItems((current) => [savedPlan, ...current.filter((item) => item.id !== savedPlan.id)].slice(0, 20));
      showToast("Rencana berhasil disimpan.");
    } catch {
      const nextHistory = [draft, ...getLocalHistory()].slice(0, 20);
      setLocalHistory(nextHistory);
      setHistoryItems(nextHistory);
      showToast("Rencana disimpan di perangkat ini.", "info");
    } finally {
      setIsSaving(false);
    }
  }

  function selectHistory(plan: SavedBudgetPlan) {
    setResult(plan.result);
    setOriginalCategories(plan.result.categories.map((category) => ({ ...category })));
    setRecommendationMeta({
      source: plan.meta?.source === "openrouter" || plan.meta?.source === "fallback" || plan.meta?.source === "client-fallback"
        ? plan.meta.source
        : "fallback",
      model: plan.meta?.model,
      generationId: plan.meta?.generationId,
      warning: plan.meta?.warning
    });
    setLastInput(plan.input);
    setAmountText(formatRupiah(plan.result.total).replace("Rp", "").trim());
    setStage("results");
    setHistoryOpen(false);
  }

  return (
    <>
      {stage === "landing" ? (
        <LandingScreen
          amountText={amountText}
          error={amountError}
          onAmountChange={handleAmountChange}
          onStart={handleStart}
          onHistory={loadHistory}
          onInsight={openInsightFromLanding}
          onLogin={() => showToast("Login belum tersedia untuk versi ini.", "info")}
        />
      ) : null}

      {stage === "loading" ? <LoadingScreen /> : null}

      {stage === "results" && result ? (
        <ResultsDashboard
          result={result}
          recommendationMeta={recommendationMeta}
          onCategoriesChange={updateCategories}
          onReset={resetAllocations}
          onNewPlan={startNewPlan}
          onSave={saveCurrentPlan}
          isSaving={isSaving}
          onHistory={loadHistory}
          showToast={showToast}
        />
      ) : null}

      <WizardDialog
        key={wizardKey}
        open={wizardOpen}
        amount={amount}
        onClose={() => setWizardOpen(false)}
        onComplete={handleComplete}
      />
      <HistoryDialog
        open={historyOpen}
        items={historyItems}
        isLoading={historyLoading}
        onOpenChange={setHistoryOpen}
        onSelect={selectHistory}
      />
      <Toast toast={toast} />
    </>
  );
}

"use client";

import { useMemo } from "react";
import { formatRupiah } from "@/lib/utils";
import type { AllocationCategory } from "@/types/budget";

export function BudgetPieChart({ categories }: { categories: AllocationCategory[] }) {
  const gradient = useMemo(() => {
    return categories.reduce(
      (accumulator, category) => {
        const start = accumulator.cursor;
        const end = start + category.percentage;

        return {
          cursor: end,
          stops: [...accumulator.stops, `${category.color} ${start}% ${end}%`]
        };
      },
      { cursor: 0, stops: [] as string[] }
    ).stops.join(", ");
  }, [categories]);

  const biggest = categories.reduce(
    (largest, category) => (category.amount > largest.amount ? category : largest),
    categories[0]
  );

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="relative aspect-square h-full max-h-[260px] w-full max-w-[260px]">
        <div
          className="absolute inset-0 rounded-full shadow-inner"
          style={{
            background: `conic-gradient(${gradient})`
          }}
          role="img"
          aria-label={`Grafik alokasi terbesar ${biggest.label} ${biggest.percentage}%`}
        />
        <div className="absolute inset-[22%] flex flex-col items-center justify-center rounded-full bg-surface-container-lowest text-center shadow-ambient">
          <span className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">Terbesar</span>
          <span className="mt-1 max-w-[120px] truncate text-sm font-bold text-on-surface">{biggest.label}</span>
          <span className="mt-1 tabular-nums text-xs font-semibold text-primary">{formatRupiah(biggest.amount)}</span>
        </div>
      </div>
    </div>
  );
}

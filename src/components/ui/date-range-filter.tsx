"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Calendar } from "lucide-react";
import { PRESETS, presetRange, type PresetKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function DateRangeFilter({
  currentFrom,
  currentTo,
}: {
  currentFrom: string;
  currentTo: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const applyRange = (from: string, to: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("from", from);
    params.set("to", to);
    params.delete("page");
    startTransition(() => router.replace(`${pathname}?${params.toString()}`, { scroll: false }));
  };

  const handlePreset = (key: PresetKey) => {
    const r = presetRange(key);
    applyRange(r.from, r.to);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Preset Buttons */}
      <div className="flex flex-wrap items-center rounded-xl border border-line bg-white p-1 shadow-xs">
        {PRESETS.map((p) => {
          const range = presetRange(p.key);
          const active = currentFrom === range.from && currentTo === range.to;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => handlePreset(p.key)}
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-semibold transition-all",
                active
                  ? "bg-primary-500 text-white shadow-xs"
                  : "text-ink hover:bg-secondary-50 hover:text-secondary-900"
              )}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Custom Date Pickers */}
      <div className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-2.5 py-1 shadow-xs">
        <Calendar className="size-3.5 text-ink-muted" />
        <input
          type="date"
          value={currentFrom}
          onChange={(e) => {
            if (e.target.value) applyRange(e.target.value, currentTo);
          }}
          className="bg-transparent text-xs font-medium text-secondary-900 outline-none"
          aria-label="Tanggal mulai"
        />
        <span className="text-xs text-ink-muted">—</span>
        <input
          type="date"
          value={currentTo}
          onChange={(e) => {
            if (e.target.value) applyRange(currentFrom, e.target.value);
          }}
          className="bg-transparent text-xs font-medium text-secondary-900 outline-none"
          aria-label="Tanggal selesai"
        />
      </div>
    </div>
  );
}


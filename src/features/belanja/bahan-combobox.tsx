"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronsUpDown, Filter, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { OptionBahan } from "./belanja-form";

type BahanComboboxProps = {
  value: number;
  options: OptionBahan[];
  onChange: (id: number) => void;
  disabled?: boolean;
  placeholder?: string;
};

const KATEGORI_TABS = ["Semua", "Sayur", "Buah", "Hewani", "Lain Lain"] as const;

export function BahanCombobox({
  value,
  options,
  onChange,
  disabled,
  placeholder = "Ketik untuk cari bahan makanan...",
}: BahanComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedKat, setSelectedKat] = useState<string>("Semua");
  const [highlightIndex, setHighlightIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedItem = useMemo(
    () => options.find((o) => o.id === value),
    [options, value]
  );

  // Filter options berdasarkan kata kunci dan kategori tab
  const filtered = useMemo(() => {
    let list = options;
    if (selectedKat !== "Semua") {
      list = list.filter((item) => item.kategori.toLowerCase() === selectedKat.toLowerCase());
    }

    const q = search.trim().toLowerCase();
    if (!q) return list;

    return list.filter((item) => {
      const matchName = item.nama.toLowerCase().includes(q);
      const matchKode = item.kode?.toLowerCase().includes(q) ?? false;
      const matchKat = item.kategori.toLowerCase().includes(q);
      return matchName || matchKode || matchKat;
    });
  }, [options, search, selectedKat]);

  // Reset highlight index saat filter berubah
  useEffect(() => {
    setHighlightIndex(0);
  }, [filtered.length]);

  // Auto scroll saat navigasi keyboard
  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.children[highlightIndex] as HTMLElement | undefined;
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [highlightIndex, open]);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleSelect = (item: OptionBahan) => {
    onChange(item.id);
    setSearch("");
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightIndex((prev) => (prev < filtered.length - 1 ? prev + 1 : prev));
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightIndex((prev) => (prev > 0 ? prev - 1 : 0));
        break;
      case "Enter":
        e.preventDefault();
        if (filtered[highlightIndex]) {
          handleSelect(filtered[highlightIndex]!);
        }
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
    }
  };

  const openSearch = () => {
    if (disabled) return;
    setOpen(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const categoryTone = (kat: string) => {
    switch (kat) {
      case "Sayur":
        return "primary" as const;
      case "Buah":
        return "accent" as const;
      case "Hewani":
        return "secondary" as const;
      default:
        return "neutral" as const;
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Trigger Button / Display */}
      {!open ? (
        <button
          type="button"
          onClick={openSearch}
          disabled={disabled}
          className={cn(
            "input input-bordered flex w-full items-center justify-between gap-2 text-left transition-all h-10 px-3 bg-base-100",
            !selectedItem && "text-ink-muted",
            disabled && "cursor-not-allowed opacity-60"
          )}
        >
          {selectedItem ? (
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {selectedItem.kode && (
                <span className="font-mono text-[10px] font-bold text-ink-muted/80 shrink-0">
                  {selectedItem.kode}
                </span>
              )}
              <span className="truncate font-bold text-secondary-900 text-sm">
                {selectedItem.nama}
              </span>
              <Badge tone={categoryTone(selectedItem.kategori)} className="shrink-0 text-[10px] py-0 px-1.5 h-4">
                {selectedItem.kategori}
              </Badge>
              <span className="ml-auto text-xs font-semibold text-secondary-800 shrink-0 tabular bg-secondary-50 px-2 py-0.5 rounded-lg border border-line/60">
                Master: {selectedItem.hargaStandar > 0 ? `${formatRupiah(selectedItem.hargaStandar)}/${selectedItem.satuan}` : "Rp 0 (Belum diset)"}
              </span>
            </div>
          ) : (
            <span className="text-xs text-ink-muted flex items-center gap-2">
              <Search className="size-3.5 text-ink-muted" />
              {placeholder}
            </span>
          )}
          <ChevronsUpDown className="size-4 shrink-0 text-ink-muted opacity-60" />
        </button>
      ) : (
        /* Input Search Saat Terbuka */
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-primary pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ketik nama, kode (SY-001), atau kategori..."
            className="input input-bordered input-primary w-full h-10 pl-9 pr-8 text-sm bg-base-100"
            autoFocus
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-secondary-900 p-0.5"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Popover Dropdown Hasil Pencarian */}
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-full rounded-2xl border border-line bg-base-100 p-2 shadow-pop animate-pop-in">
          {/* Filter Tab Kategori Cepat */}
          <div className="mb-2 flex flex-wrap items-center gap-1 border-b border-line/60 pb-2">
            <span className="text-[11px] font-semibold text-ink-muted mr-1 flex items-center gap-1">
              <Filter className="size-3" /> Filter:
            </span>
            {KATEGORI_TABS.map((kat) => (
              <button
                key={kat}
                type="button"
                onClick={() => setSelectedKat(kat)}
                className={cn(
                  "btn btn-xs rounded-lg text-[11px] font-semibold transition-all",
                  selectedKat === kat
                    ? "btn-primary text-white"
                    : "btn-ghost text-ink-muted hover:bg-base-200"
                )}
              >
                {kat}
              </button>
            ))}
          </div>

          <ul
            ref={listRef}
            className="max-h-64 overflow-y-auto space-y-0.5 scrollbar-thin"
            role="listbox"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-6 text-center text-xs text-ink-muted">
                Tidak ditemukan bahan yang cocok dengan kata kunci &quot;{search}&quot;.
              </li>
            ) : (
              filtered.map((item, idx) => {
                const isSelected = item.id === value;
                const isHighlighted = idx === highlightIndex;

                return (
                  <li
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setHighlightIndex(idx)}
                    role="option"
                    aria-selected={isSelected}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition-colors",
                      isHighlighted ? "bg-primary-50 text-secondary-900" : "text-ink hover:bg-base-200",
                      isSelected && "font-bold text-primary-700 bg-primary-100/50"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {item.kode && (
                        <span className="font-mono text-[10px] text-ink-muted shrink-0">
                          {item.kode}
                        </span>
                      )}
                      <span className="truncate font-semibold text-secondary-900">
                        {item.nama}
                      </span>
                      <Badge tone={categoryTone(item.kategori)} className="shrink-0 text-[10px] py-0 px-1.5 h-4">
                        {item.kategori}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.hargaStandar > 0 ? (
                        <span className="tabular text-xs font-bold text-secondary-900 bg-base-200 px-2 py-0.5 rounded-md border border-line/70">
                          Harga Master: {formatRupiah(item.hargaStandar)}
                          <span className="text-[10px] font-normal text-ink-muted">/{item.satuan}</span>
                        </span>
                      ) : (
                        <span className="tabular text-[11px] font-medium text-accent-700 bg-accent-50 px-2 py-0.5 rounded-md">
                          Harga Master: Rp 0
                        </span>
                      )}
                      {isSelected && <Check className="size-3.5 text-primary-600" />}
                    </div>
                  </li>
                );
              })
            )}
          </ul>

          <div className="flex items-center justify-between border-t border-line/60 px-2 pt-1.5 text-[10px] text-ink-muted">
            <span>Menampilkan {filtered.length} bahan makanan</span>
            <span>Gunakan panah ↑ ↓ dan Enter</span>
          </div>
        </div>
      )}
    </div>
  );
}

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Konversi Prisma.Decimal / string / number menjadi number biasa. */
export function toNum(value: { toString(): string } | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number") return value;
  const n = Number(value.toString());
  return Number.isFinite(n) ? n : 0;
}

/** Persentase perubahan dari `base` ke `value`. Mengembalikan 0 jika base 0. */
export function pctChange(value: number, base: number): number {
  if (base === 0) return 0;
  return ((value - base) / base) * 100;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}


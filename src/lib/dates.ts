/**
 * Utilitas tanggal. Tanggal transaksi disimpan sebagai `@db.Date` (UTC midnight),
 * sehingga seluruh perhitungan rentang dilakukan dalam UTC berbasis string ISO "YYYY-MM-DD".
 * "Hari ini" mengikuti zona waktu Asia/Jakarta.
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function todayIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  return !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime());
}

export function parseIsoDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDaysIso(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toIsoDate(d);
}

export function startOfMonthIso(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}

export function endOfMonthIso(iso: string): string {
  const [y, m] = iso.split("-").map(Number) as [number, number];
  return toIsoDate(new Date(Date.UTC(y, m, 0)));
}

export function addMonthsIso(iso: string, months: number): string {
  const [y, m] = iso.split("-").map(Number) as [number, number];
  return toIsoDate(new Date(Date.UTC(y, m - 1 + months, 1)));
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((parseIsoDate(toIso).getTime() - parseIsoDate(fromIso).getTime()) / 86_400_000) + 1;
}

/** Senin dari minggu tanggal tersebut (ISO week). */
export function startOfWeekIso(iso: string): string {
  const d = parseIsoDate(iso);
  const dow = (d.getUTCDay() + 6) % 7; // 0 = Senin
  d.setUTCDate(d.getUTCDate() - dow);
  return toIsoDate(d);
}

export type DateRange = { from: string; to: string };

export type PresetKey = "bulan-ini" | "bulan-lalu" | "3-bulan" | "tahun-ini" | "7-hari" | "30-hari";

export const PRESETS: { key: PresetKey; label: string }[] = [
  { key: "7-hari", label: "7 hari" },
  { key: "30-hari", label: "30 hari" },
  { key: "bulan-ini", label: "Bulan ini" },
  { key: "bulan-lalu", label: "Bulan lalu" },
  { key: "3-bulan", label: "3 bulan" },
  { key: "tahun-ini", label: "Tahun ini" },
];

export function presetRange(key: PresetKey, today = todayIso()): DateRange {
  switch (key) {
    case "7-hari":
      return { from: addDaysIso(today, -6), to: today };
    case "30-hari":
      return { from: addDaysIso(today, -29), to: today };
    case "bulan-ini":
      return { from: startOfMonthIso(today), to: endOfMonthIso(today) };
    case "bulan-lalu": {
      const start = addMonthsIso(today, -1);
      return { from: start, to: endOfMonthIso(start) };
    }
    case "3-bulan":
      return { from: addMonthsIso(today, -2), to: endOfMonthIso(today) };
    case "tahun-ini":
      return { from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` };
  }
}

/** Ambil rentang dari searchParams; fallback ke bulan berjalan. */
export function resolveRange(
  params: { from?: string | string[]; to?: string | string[] },
  fallback: PresetKey = "bulan-ini",
): DateRange {
  const from = typeof params.from === "string" ? params.from : undefined;
  const to = typeof params.to === "string" ? params.to : undefined;
  if (isIsoDate(from) && isIsoDate(to) && from <= to) return { from, to };
  return presetRange(fallback);
}

/** Rentang periode sebelumnya dengan panjang yang sama (untuk perbandingan). */
export function previousRange({ from, to }: DateRange): DateRange {
  const len = daysBetween(from, to);
  return { from: addDaysIso(from, -len), to: addDaysIso(from, -1) };
}

export function rangeToPrisma({ from, to }: DateRange): { gte: Date; lte: Date } {
  return { gte: parseIsoDate(from), lte: parseIsoDate(to) };
}


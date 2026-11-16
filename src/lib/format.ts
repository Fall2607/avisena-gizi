const rupiahFmt = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const numberFmt = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

const compactFmt = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Semua tanggal transaksi disimpan sebagai UTC midnight (@db.Date), jadi format di UTC. */
const dateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const dateLongFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const dateTimeFmt = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

const monthFmt = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const monthShortFmt = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" });

export const formatRupiah = (n: number): string => rupiahFmt.format(n);
export const formatNumber = (n: number): string => numberFmt.format(n);
export const formatCompact = (n: number): string => compactFmt.format(n);
export const formatDate = (d: Date): string => dateFmt.format(d);
export const formatDateLong = (d: Date): string => dateLongFmt.format(d);
export const formatDateTime = (d: Date): string => dateTimeFmt.format(d);
export const formatMonth = (d: Date): string => monthFmt.format(d);
export const formatMonthShort = (d: Date): string => monthShortFmt.format(d);

export function formatPct(n: number, withSign = true): string {
  const sign = withSign && n > 0 ? "+" : "";
  return `${sign}${n.toLocaleString("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
}

export const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;


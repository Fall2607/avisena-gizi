import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  Receipt,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DateRangeFilter } from "@/components/ui/date-range-filter";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TableWrap, TD, TH, THead, TR } from "@/components/ui/table";
import {
  KomposisiKategoriChart,
  SupplierBelanjaChart,
  TopBahanChart,
  TrenBelanjaChart,
} from "@/features/dashboard/dashboard-charts";
import { daysBetween, rangeToPrisma, resolveRange, toIsoDate } from "@/lib/dates";
import { formatDate, formatPct, formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { cn, round2, toNum } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard Analisa Belanja" };

type Props = {
  searchParams: Promise<{ from?: string; to?: string }>;
};

export default async function DashboardPage({ searchParams }: Props) {
  const params = await searchParams;
  const range = resolveRange(params, "bulan-ini");

  // Rentang tanggal untuk query
  const dateFilter = rangeToPrisma(range);

  // Cari tahun & bulan untuk alokasi anggaran
  const fromDate = new Date(`${range.from}T00:00:00Z`);
  const tahun = fromDate.getUTCFullYear();
  const bulan = fromDate.getUTCMonth() + 1;

  // Query paralel data dashboard
  const [belanjaList, anggaranData, allBahan] = await Promise.all([
    prisma.belanja.findMany({
      where: { tanggal: dateFilter },
      orderBy: { tanggal: "asc" },
      include: {
        supplier: true,
        items: {
          include: {
            bahan: {
              include: { kategori: true, satuan: true },
            },
          },
        },
      },
    }),
    prisma.anggaran.findUnique({
      where: { tahun_bulan: { tahun, bulan } },
    }),
    prisma.bahanMakanan.findMany({
      where: { status_aktif: true },
      select: { id_bahan: true, nama_bahan: true, harga_awal: true },
    }),
  ]);

  // 1. Hitung Total & KPI
  const totalBelanja = belanjaList.reduce((sum, b) => sum + toNum(b.total), 0);
  const totalNota = belanjaList.length;

  const nominalAnggaran = anggaranData ? toNum(anggaranData.nominal) : 0;
  const sisaAnggaran = nominalAnggaran - totalBelanja;
  const pctAnggaran = nominalAnggaran > 0 ? (totalBelanja / nominalAnggaran) * 100 : 0;

  // Rata-rata belanja per hari unik transaksi
  const uniqueDates = new Set(belanjaList.map((b) => toIsoDate(b.tanggal)));
  const daysCount = uniqueDates.size || 1;
  const avgPerHari = totalBelanja / daysCount;

  // 2. Data Tren Belanja Harian (Area Chart)
  const dailyMap = new Map<string, number>();
  for (const b of belanjaList) {
    const key = toIsoDate(b.tanggal);
    dailyMap.set(key, (dailyMap.get(key) ?? 0) + toNum(b.total));
  }
  const trenData = Array.from(dailyMap.entries()).map(([rawDate, nominal]) => ({
    tanggalLabel: formatDate(new Date(`${rawDate}T00:00:00Z`)),
    nominal: round2(nominal),
  }));

  // 3. Komposisi per Kategori (Donut Chart)
  const kategoriMap = new Map<string, number>();
  const bahanAggMap = new Map<
    number,
    { nama: string; satuan: string; totalNominal: number; totalQty: number }
  >();
  let countKenaikan = 0;

  for (const b of belanjaList) {
    for (const it of b.items) {
      const subtotal = toNum(it.subtotal);
      const qty = toNum(it.qty);
      const actual = toNum(it.harga_satuan);
      const std = toNum(it.harga_standar);

      if (actual > std) countKenaikan++;

      // Kategori
      const katNama = it.bahan.kategori.nama_kategori;
      kategoriMap.set(katNama, (kategoriMap.get(katNama) ?? 0) + subtotal);

      // Bahan
      const currentBahan = bahanAggMap.get(it.id_bahan) ?? {
        nama: it.bahan.nama_bahan,
        satuan: it.bahan.satuan.nama_satuan,
        totalNominal: 0,
        totalQty: 0,
      };
      currentBahan.totalNominal += subtotal;
      currentBahan.totalQty += qty;
      bahanAggMap.set(it.id_bahan, currentBahan);
    }
  }

  const kategoriData = Array.from(kategoriMap.entries())
    .map(([nama, nominal]) => ({
      nama,
      nominal: round2(nominal),
      pct: totalBelanja > 0 ? (nominal / totalBelanja) * 100 : 0,
    }))
    .sort((a, b) => b.nominal - a.nominal);

  // 4. Top 10 Bahan Terbanyak Dibeli
  const topBahanData = Array.from(bahanAggMap.values())
    .map((b) => ({
      nama: b.nama,
      satuan: b.satuan,
      totalNominal: round2(b.totalNominal),
      totalQty: round2(b.totalQty),
    }))
    .sort((a, b) => b.totalNominal - a.totalNominal)
    .slice(0, 10);

  // 5. Belanja per Supplier
  const supplierMap = new Map<string, { totalNominal: number; totalNota: number }>();
  for (const b of belanjaList) {
    const sName = b.supplier.nama_supplier;
    const current = supplierMap.get(sName) ?? { totalNominal: 0, totalNota: 0 };
    current.totalNominal += toNum(b.total);
    current.totalNota += 1;
    supplierMap.set(sName, current);
  }
  const supplierData = Array.from(supplierMap.entries()).map(([nama, val]) => ({
    nama,
    totalNominal: round2(val.totalNominal),
    totalNota: val.totalNota,
  }));

  // 6. Transaksi Terbaru (5 nota terakhir)
  const recentBelanja = [...belanjaList].reverse().slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Header Dashboard */}
      <PageHeader
        eyebrow="Analisa & Monitoring"
        title="Dashboard Belanja Dapur Gizi"
        description="Ikhtisar menyeluruh pengeluaran belanja harian bahan makanan Instalasi Gizi RSU Avisena Cimahi."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/laporan" className={buttonClasses("outline")}>
              <FileSpreadsheet /> Laporan & Export
            </Link>
            <Link href="/belanja/baru" className={buttonClasses("primary")}>
              <Plus /> Input Belanja
            </Link>
          </div>
        }
      />

      {/* Date Range Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-3 shadow-card">
        <DateRangeFilter currentFrom={range.from} currentTo={range.to} />
        <span className="text-xs font-medium text-ink-muted">
          Periode: <strong className="text-secondary-900">{formatDate(new Date(`${range.from}T00:00:00Z`))}</strong> s.d.{" "}
          <strong className="text-secondary-900">{formatDate(new Date(`${range.to}T00:00:00Z`))}</strong>
        </span>
      </div>

      {/* 4 Kartu KPI Utama */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Belanja */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-ink-muted">Total Realisasi Belanja</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
              <ShoppingBag className="size-4" />
            </span>
          </div>
          <p className="mt-2 tabular text-2xl font-black text-secondary-900">
            {formatRupiah(totalBelanja)}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Dari {totalNota} nota ({daysCount} hari belanja aktif)
          </p>
        </Card>

        {/* Realisasi vs Anggaran */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-ink-muted">Pagu Anggaran ({nominalAnggaran > 0 ? "Bulan Ini" : "Belum Diset"})</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-secondary-50 text-secondary-600">
              <Wallet className="size-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <p className="tabular text-2xl font-black text-secondary-900">
              {nominalAnggaran > 0 ? formatRupiah(nominalAnggaran) : "—"}
            </p>
            {nominalAnggaran > 0 && (
              <Badge tone={pctAnggaran > 100 ? "danger" : "success"}>
                {formatPct(pctAnggaran, false)}
              </Badge>
            )}
          </div>
          {nominalAnggaran > 0 ? (
            <div className="mt-2 space-y-1">
              <progress
                className={cn(
                  "progress w-full h-1.5",
                  pctAnggaran > 100 ? "progress-warning" : "progress-primary"
                )}
                value={Math.min(pctAnggaran, 100)}
                max="100"
              />
              <p className="text-[11px] text-ink-muted">
                Sisa: <span className={sisaAnggaran < 0 ? "font-bold text-red-600" : "font-semibold"}>{formatRupiah(sisaAnggaran)}</span>
              </p>
            </div>
          ) : (
            <p className="mt-2 text-[11px] text-ink-muted">
              <Link href="/anggaran" className="text-primary-600 underline">
                Atur nominal anggaran
              </Link>
            </p>
          )}
        </Card>

        {/* Rata-rata per Hari */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-ink-muted">Rata-rata Belanja / Hari</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
              <Receipt className="size-4" />
            </span>
          </div>
          <p className="mt-2 tabular text-2xl font-black text-secondary-900">
            {formatRupiah(avgPerHari)}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Rata-rata per nota: {formatRupiah(totalNota > 0 ? totalBelanja / totalNota : 0)}
          </p>
        </Card>

        {/* Item Kenaikan Harga */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-ink-muted">Item Naik vs Standar</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
              <TrendingUp className="size-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="text-2xl font-black text-accent-700">{countKenaikan}</p>
            <span className="text-xs text-ink-muted">transaksi item</span>
          </div>
          <p className="mt-1 text-[11px] text-ink-muted">
            <Link href="/analisa-harga" className="text-primary-600 font-semibold hover:underline">
              Lihat analisa pergerakan harga →
            </Link>
          </p>
        </Card>
      </div>

      {/* Grid Grafik Baris 1: Tren & Komposisi Kategori */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <TrenBelanjaChart data={trenData} />
        </div>
        <div className="lg:col-span-5">
          <KomposisiKategoriChart data={kategoriData} />
        </div>
      </div>

      {/* Grid Grafik Baris 2: Top 10 Bahan & Belanja per Supplier */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <TopBahanChart data={topBahanData} />
        </div>
        <div className="lg:col-span-5">
          <SupplierBelanjaChart data={supplierData} />
        </div>
      </div>

      {/* Tabel Transaksi Belanja Terkini */}
      <Card className="p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <CardHeader
            title="Transaksi Belanja Terkini"
            description="Daftar faktur pembelian bahan makanan terbaru pada periode ini."
            className="p-0"
          />
          <Link href="/belanja" className="text-xs font-semibold text-primary-600 hover:underline">
            Lihat Semua Transaksi →
          </Link>
        </div>

        <div className="mt-4">
          {recentBelanja.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">Belum ada transaksi pada periode ini.</p>
          ) : (
            <TableWrap>
              <Table>
                <THead>
                  <TR>
                    <TH>Tanggal</TH>
                    <TH>No. Nota</TH>
                    <TH>Supplier</TH>
                    <TH className="text-center">Jumlah Item</TH>
                    <TH className="text-right">Total Belanja</TH>
                    <TH className="text-right">Aksi</TH>
                  </TR>
                </THead>
                <tbody>
                  {recentBelanja.map((b) => (
                    <TR key={b.id_belanja}>
                      <TD className="font-semibold text-secondary-900">{formatDate(b.tanggal)}</TD>
                      <TD className="font-mono text-xs text-primary-700 font-bold">
                        {b.no_nota || `#${b.id_belanja}`}
                      </TD>
                      <TD className="text-xs font-medium text-secondary-800">{b.supplier.nama_supplier}</TD>
                      <TD className="text-center">
                        <Badge tone="secondary">{b.items.length} item</Badge>
                      </TD>
                      <TD className="text-right tabular font-black text-secondary-900">
                        {formatRupiah(toNum(b.total))}
                      </TD>
                      <TD className="text-right">
                        <Link
                          href={`/belanja/${b.id_belanja}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-primary-600 hover:text-primary-700"
                        >
                          Rincian <ArrowUpRight className="size-3.5" />
                        </Link>
                      </TD>
                    </TR>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
          )}
        </div>
      </Card>
    </div>
  );
}


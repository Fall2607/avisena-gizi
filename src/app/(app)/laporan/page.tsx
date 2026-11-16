import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Download, FileSpreadsheet, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DateRangeFilter } from "@/components/ui/date-range-filter";
import { PageHeader } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { Table, TableWrap, TD, TH, THead, TR } from "@/components/ui/table";
import { UrlSelect } from "@/components/ui/url-filters";
import { rangeToPrisma, resolveRange, toIsoDate } from "@/lib/dates";
import { formatDate, formatNumber, formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { round2, toNum } from "@/lib/utils";

export const metadata: Metadata = { title: "Laporan & Rekapitulasi Belanja" };

type Props = {
  searchParams: Promise<{
    from?: string;
    to?: string;
    supplier?: string;
    kategori?: string;
    mode?: string;
  }>;
};

export default async function LaporanPage({ searchParams }: Props) {
  const params = await searchParams;
  const range = resolveRange(params, "bulan-ini");
  const { supplier, kategori, mode = "nota" } = params;

  const [suppliers, categories] = await Promise.all([
    prisma.supplier.findMany({ orderBy: { nama_supplier: "asc" } }),
    prisma.kategori.findMany({ orderBy: { nama_kategori: "asc" } }),
  ]);

  const supplierId = supplier ? Number(supplier) : undefined;
  const kategoriId = kategori ? Number(kategori) : undefined;

  const dateFilter = rangeToPrisma(range);

  const belanjaList = await prisma.belanja.findMany({
    where: {
      tanggal: dateFilter,
      id_supplier: supplierId,
      ...(kategoriId
        ? { items: { some: { bahan: { id_kategori: kategoriId } } } }
        : {}),
    },
    orderBy: [{ tanggal: "asc" }, { id_belanja: "asc" }],
    include: {
      supplier: true,
      items: {
        where: kategoriId ? { bahan: { id_kategori: kategoriId } } : undefined,
        include: {
          bahan: {
            include: { kategori: true, satuan: true },
          },
        },
      },
    },
  });

  // Kalkulasi agregat
  let grandTotal = 0;
  const bahanAggMap = new Map<
    number,
    { nama: string; kategori: string; satuan: string; totalQty: number; totalNominal: number }
  >();
  const dailyAggMap = new Map<string, { tanggal: Date; totalNota: number; totalNominal: number }>();

  for (const b of belanjaList) {
    const dayKey = toIsoDate(b.tanggal);
    const dayObj = dailyAggMap.get(dayKey) ?? {
      tanggal: b.tanggal,
      totalNota: 0,
      totalNominal: 0,
    };
    dayObj.totalNota += 1;

    for (const it of b.items) {
      const sub = toNum(it.subtotal);
      const qty = toNum(it.qty);
      grandTotal += sub;
      dayObj.totalNominal += sub;

      const curBahan = bahanAggMap.get(it.id_bahan) ?? {
        nama: it.bahan.nama_bahan,
        kategori: it.bahan.kategori.nama_kategori,
        satuan: it.bahan.satuan.nama_satuan,
        totalQty: 0,
        totalNominal: 0,
      };
      curBahan.totalQty += qty;
      curBahan.totalNominal += sub;
      bahanAggMap.set(it.id_bahan, curBahan);
    }

    dailyAggMap.set(dayKey, dayObj);
  }

  const bahanAggList = Array.from(bahanAggMap.values()).sort(
    (a, b) => b.totalNominal - a.totalNominal
  );
  const dailyAggList = Array.from(dailyAggMap.values()).sort(
    (a, b) => a.tanggal.getTime() - b.tanggal.getTime()
  );

  // Link download Excel
  const excelQuery = new URLSearchParams();
  excelQuery.set("from", range.from);
  excelQuery.set("to", range.to);
  if (supplierId) excelQuery.set("supplier", String(supplierId));
  if (kategoriId) excelQuery.set("kategori", String(kategoriId));
  const excelHref = `/api/export/excel?${excelQuery.toString()}`;

  return (
    <div className="space-y-6">
      {/* Header Cetak Formal RSU Avisena */}
      <div className="hidden print:mb-6 print:block">
        <div className="flex items-center justify-between border-b-2 border-secondary-900 pb-3">
          <div className="flex items-center gap-3">
            <Image src="/logo-avisena.png" alt="Logo Avisena" width={80} height={92} priority />
            <div>
              <h1 className="text-lg font-black uppercase tracking-tight text-secondary-900">
                RSU Avisena Cimahi
              </h1>
              <p className="text-xs text-secondary-700">Instalasi Gizi & Tata Boga</p>
              <p className="text-[11px] text-ink-muted">
                Jl. Raya Cimahi No. 123, Cimahi · Telp. (022) 664-0000
              </p>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-base font-bold text-secondary-900">REKAPITULASI BELANJA GIZI</h2>
            <p className="text-xs font-semibold text-secondary-800">
              Periode: {formatDate(new Date(`${range.from}T00:00:00Z`))} s.d.{" "}
              {formatDate(new Date(`${range.to}T00:00:00Z`))}
            </p>
          </div>
        </div>
      </div>

      <div className="no-print">
        <PageHeader
          eyebrow="Pelaporan & Arsip"
          title="Laporan & Rekapitulasi Belanja"
          description="Eksport data transaksi belanja bahan makanan gizi ke format Excel (.xlsx) atau cetak laporan resmi PDF."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <a href={excelHref} download className={buttonClasses("primary")}>
                <Download /> Download Excel (.xlsx)
              </a>
              <PrintButton label="Cetak Laporan / PDF" />
            </div>
          }
        />

        {/* Filter Bar */}
        <div className="space-y-3">
          <DateRangeFilter currentFrom={range.from} currentTo={range.to} />

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <UrlSelect
              param="mode"
              allLabel="Format Tampilan"
              options={[
                { value: "nota", label: "Rekap per Faktur / Nota" },
                { value: "bahan", label: "Rekap per Bahan Makanan" },
                { value: "harian", label: "Rekap Harian" },
              ]}
              className="w-full sm:w-60"
            />
            <UrlSelect
              param="supplier"
              allLabel="Semua Supplier"
              options={suppliers.map((s) => ({
                value: String(s.id_supplier),
                label: s.nama_supplier,
              }))}
              className="w-full sm:w-60"
            />
            <UrlSelect
              param="kategori"
              allLabel="Semua Kategori"
              options={categories.map((c) => ({
                value: String(c.id_kategori),
                label: c.nama_kategori,
              }))}
              className="w-full sm:w-56"
            />
          </div>
        </div>
      </div>

      {/* Ringkasan Singkat Laporan */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Total Pembelanjaan</p>
          <p className="mt-1 tabular text-xl font-black text-secondary-900 sm:text-2xl">
            {formatRupiah(grandTotal)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Jumlah Nota</p>
          <p className="mt-1 text-xl font-black text-secondary-900 sm:text-2xl">
            {belanjaList.length} faktur
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Bahan Terlibat</p>
          <p className="mt-1 text-xl font-black text-secondary-900 sm:text-2xl">
            {bahanAggMap.size} jenis bahan
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Hari Belanja Aktif</p>
          <p className="mt-1 text-xl font-black text-secondary-900 sm:text-2xl">
            {dailyAggMap.size} hari
          </p>
        </Card>
      </div>

      {/* Konten Berdasarkan Mode Tampilan */}
      <Card className="p-4 sm:p-5">
        {mode === "bahan" ? (
          <div>
            <CardHeader
              title={`Rekap Pengeluaran per Bahan Makanan (${bahanAggList.length} Bahan)`}
              description="Daftar akumulasi kuantitas dan total rupiah yang dibelanjakan untuk setiap bahan makanan."
              className="p-0 mb-4"
            />
            <TableWrap>
              <Table>
                <THead>
                  <TR>
                    <TH className="w-12 text-center">No.</TH>
                    <TH>Nama Bahan Makanan</TH>
                    <TH>Kategori</TH>
                    <TH className="text-center">Satuan</TH>
                    <TH className="text-right">Total Kuantitas</TH>
                    <TH className="text-right">Rata-rata Harga</TH>
                    <TH className="text-right">Total Pembelian</TH>
                  </TR>
                </THead>
                <tbody>
                  {bahanAggList.map((item, idx) => {
                    const avg = item.totalQty > 0 ? item.totalNominal / item.totalQty : 0;
                    return (
                      <TR key={item.nama}>
                        <TD className="text-center text-xs text-ink-muted">{idx + 1}</TD>
                        <TD className="font-bold text-secondary-900">{item.nama}</TD>
                        <TD>
                          <Badge tone="secondary">{item.kategori}</Badge>
                        </TD>
                        <TD className="text-center text-xs text-ink">{item.satuan}</TD>
                        <TD className="text-right tabular font-semibold text-secondary-900">
                          {formatNumber(item.totalQty)}
                        </TD>
                        <TD className="text-right tabular text-xs text-ink-muted">
                          {formatRupiah(avg)}
                        </TD>
                        <TD className="text-right tabular font-black text-secondary-900">
                          {formatRupiah(item.totalNominal)}
                        </TD>
                      </TR>
                    );
                  })}
                </tbody>
              </Table>
            </TableWrap>
          </div>
        ) : mode === "harian" ? (
          <div>
            <CardHeader
              title={`Rekap Belanja Harian (${dailyAggList.length} Hari)`}
              description="Rangkuman total pengeluaran belanja gizi harian pada periode terpilih."
              className="p-0 mb-4"
            />
            <TableWrap>
              <Table>
                <THead>
                  <TR>
                    <TH>Tanggal</TH>
                    <TH className="text-center">Jumlah Nota</TH>
                    <TH className="text-right">Total Belanja</TH>
                  </TR>
                </THead>
                <tbody>
                  {dailyAggList.map((d) => (
                    <TR key={toIsoDate(d.tanggal)}>
                      <TD className="font-bold text-secondary-900">{formatDate(d.tanggal)}</TD>
                      <TD className="text-center">
                        <Badge tone="secondary">{d.totalNota} nota</Badge>
                      </TD>
                      <TD className="text-right tabular font-black text-secondary-900">
                        {formatRupiah(d.totalNominal)}
                      </TD>
                    </TR>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
          </div>
        ) : (
          <div>
            <CardHeader
              title={`Rekap Daftar Nota Belanja (${belanjaList.length} Nota)`}
              description="Daftar faktur pembelian bahan makanan gizi dari seluruh rekanan supplier."
              className="p-0 mb-4"
            />
            <TableWrap>
              <Table>
                <THead>
                  <TR>
                    <TH>Tanggal</TH>
                    <TH>No. Nota</TH>
                    <TH>Supplier</TH>
                    <TH className="text-center">Bahan</TH>
                    <TH>Petugas</TH>
                    <TH className="text-right">Total Nota</TH>
                  </TR>
                </THead>
                <tbody>
                  {belanjaList.map((b) => (
                    <TR key={b.id_belanja}>
                      <TD className="font-semibold text-secondary-900">{formatDate(b.tanggal)}</TD>
                      <TD className="font-mono text-xs font-bold text-primary-700">
                        {b.no_nota || `#${b.id_belanja}`}
                      </TD>
                      <TD className="text-xs font-medium text-secondary-800">{b.supplier.nama_supplier}</TD>
                      <TD className="text-center">
                        <Badge tone="secondary">{b.items.length} item</Badge>
                      </TD>
                      <TD className="text-xs text-ink-muted">{b.dibuat_oleh}</TD>
                      <TD className="text-right tabular font-black text-secondary-900">
                        {formatRupiah(toNum(b.total))}
                      </TD>
                    </TR>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
          </div>
        )}

        {/* Total Keseluruhan Footer */}
        <div className="mt-4 flex justify-end border-t border-line pt-4 text-base font-black text-secondary-900">
          <div className="flex w-full max-w-xs justify-between">
            <span>Total Keseluruhan:</span>
            <span className="tabular text-primary-600">{formatRupiah(grandTotal)}</span>
          </div>
        </div>

        {/* Tanda Tangan Cetak Laporan */}
        <div className="mt-12 hidden grid-cols-2 text-center text-xs print:grid">
          <div>
            <p>Mengetahui,</p>
            <p className="font-semibold">Direktur RSU Avisena Cimahi</p>
            <div className="h-16" />
            <p className="font-bold underline">(.......................................)</p>
          </div>
          <div>
            <p>Cimahi, {formatDate(new Date())}</p>
            <p className="font-semibold">Kepala Instalasi Gizi</p>
            <div className="h-16" />
            <p className="font-bold underline">(.......................................)</p>
          </div>
        </div>
      </Card>
    </div>
  );
}


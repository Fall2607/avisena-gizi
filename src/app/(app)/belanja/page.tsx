import type { Metadata } from "next";
import Link from "next/link";
import { Camera, Eye, Pencil, Plus, ShoppingBasket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { DateRangeFilter } from "@/components/ui/date-range-filter";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TableWrap, TD, TH, THead, TR } from "@/components/ui/table";
import { SearchInput, UrlSelect } from "@/components/ui/url-filters";
import { rangeToPrisma, resolveRange } from "@/lib/dates";
import { formatDate, formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { toNum } from "@/lib/utils";
import { deleteBelanja } from "@/server/actions/belanja";

export const metadata: Metadata = { title: "Daftar Belanja Harian" };

type Props = {
  searchParams: Promise<{
    from?: string;
    to?: string;
    supplier?: string;
    q?: string;
  }>;
};

export default async function BelanjaListPage({ searchParams }: Props) {
  const params = await searchParams;
  const range = resolveRange(params, "bulan-ini");
  const { supplier, q } = params;

  const suppliers = await prisma.supplier.findMany({
    orderBy: { nama_supplier: "asc" },
  });

  const whereClause: {
    tanggal: { gte: Date; lte: Date };
    id_supplier?: number;
    OR?: Array<{ no_nota?: { contains: string; mode: "insensitive" }; catatan?: { contains: string; mode: "insensitive" } }>;
  } = {
    tanggal: rangeToPrisma(range),
  };

  if (supplier) {
    const sid = Number(supplier);
    if (!Number.isNaN(sid)) whereClause.id_supplier = sid;
  }

  if (q) {
    whereClause.OR = [
      { no_nota: { contains: q, mode: "insensitive" } },
      { catatan: { contains: q, mode: "insensitive" } },
    ];
  }

  const belanjaList = await prisma.belanja.findMany({
    where: whereClause,
    orderBy: [{ tanggal: "desc" }, { id_belanja: "desc" }],
    include: {
      supplier: true,
      _count: {
        select: { items: true },
      },
    },
  });

  // Kalkulasi KPI
  const totalBelanja = belanjaList.reduce((acc, b) => acc + toNum(b.total), 0);
  const totalNota = belanjaList.length;
  const avgPerNota = totalNota > 0 ? totalBelanja / totalNota : 0;
  const uniqueSuppliers = new Set(belanjaList.map((b) => b.id_supplier)).size;

  return (
    <div>
      <PageHeader
        eyebrow="Transaksi Harian"
        title="Daftar Belanja Bahan Makanan"
        description="Rekapitulasi seluruh nota belanja harian dapur gizi RSU Avisena Cimahi."
        actions={
          <Link href="/belanja/baru" className={buttonClasses("primary")}>
            <Plus /> Input Belanja Baru
          </Link>
        }
      />

      {/* Filter Bar */}
      <div className="mb-6 space-y-3">
        <DateRangeFilter currentFrom={range.from} currentTo={range.to} />

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <SearchInput placeholder="Cari No. Nota atau catatan..." className="w-full sm:w-80" />
          <UrlSelect
            param="supplier"
            allLabel="Semua Supplier"
            options={suppliers.map((s) => ({
              value: String(s.id_supplier),
              label: s.nama_supplier,
            }))}
            className="w-full sm:w-60"
          />
        </div>
      </div>

      {/* KPI Singkat */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Total Pengeluaran</p>
          <p className="mt-1 tabular text-xl font-black text-secondary-900 sm:text-2xl">
            {formatRupiah(totalBelanja)}
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Total Nota</p>
          <p className="mt-1 text-xl font-black text-secondary-900 sm:text-2xl">{totalNota} nota</p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Rata-rata per Nota</p>
          <p className="mt-1 tabular text-xl font-black text-primary-700 sm:text-2xl">
            {formatRupiah(avgPerNota)}
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Supplier Aktif</p>
          <p className="mt-1 text-xl font-black text-secondary-900 sm:text-2xl">{uniqueSuppliers} mitra</p>
        </Card>
      </div>

      {/* Tabel Transaksi */}
      <Card className="p-4 sm:p-5">
        {belanjaList.length === 0 ? (
          <EmptyState
            icon={ShoppingBasket}
            title="Tidak ada transaksi belanja"
            description="Tidak ditemukan nota belanja pada rentang tanggal atau filter yang dipilih."
            action={
              <Link href="/belanja/baru" className={buttonClasses("primary", "sm")}>
                <Plus /> Input Belanja Hari Ini
              </Link>
            }
          />
        ) : (
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <TH>Tanggal</TH>
                  <TH>No. Nota</TH>
                  <TH>Supplier</TH>
                  <TH className="text-center">Item</TH>
                  <TH className="text-right">Total Belanja</TH>
                  <TH>Petugas</TH>
                  <TH className="text-right">Aksi</TH>
                </TR>
              </THead>
              <tbody>
                {belanjaList.map((b) => (
                  <TR key={b.id_belanja}>
                    <TD className="font-semibold text-secondary-900">{formatDate(b.tanggal)}</TD>
                    <TD>
                      <Link
                        href={`/belanja/${b.id_belanja}`}
                        className="font-mono text-xs font-bold text-primary-700 hover:underline"
                      >
                        {b.no_nota || `#${b.id_belanja}`}
                      </Link>
                      {b.foto_nota && (
                        <span className="ml-1.5 inline-flex items-center text-ink-muted" title="Ada foto struk">
                          <Camera className="size-3 text-secondary-600" />
                        </span>
                      )}
                    </TD>
                    <TD className="text-xs font-medium text-secondary-800">{b.supplier.nama_supplier}</TD>
                    <TD className="text-center">
                      <Badge tone="secondary">{b._count.items} bahan</Badge>
                    </TD>
                    <TD className="text-right tabular font-black text-secondary-900">
                      {formatRupiah(toNum(b.total))}
                    </TD>
                    <TD className="text-xs text-ink-muted">{b.dibuat_oleh}</TD>
                    <TD className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/belanja/${b.id_belanja}`}
                          className={buttonClasses("ghost", "icon-sm")}
                          title="Lihat Rincian"
                        >
                          <Eye />
                        </Link>
                        <Link
                          href={`/belanja/${b.id_belanja}/edit`}
                          className={buttonClasses("ghost", "icon-sm")}
                          title="Ubah Nota"
                        >
                          <Pencil />
                        </Link>
                        <ConfirmDelete
                          action={deleteBelanja}
                          id={b.id_belanja}
                          title="Hapus Nota Belanja"
                          description={`Yakin ingin menghapus nota "${b.no_nota || `#${b.id_belanja}`}"? Data item belanja di dalamnya akan ikut terhapus.`}
                        />
                      </div>
                    </TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}


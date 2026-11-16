import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, FileText, Pencil, TrendingDown, TrendingUp, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { PageHeader } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { Table, TableWrap, TD, TH, THead, TR } from "@/components/ui/table";
import { FotoNotaModal } from "@/features/belanja/foto-modal";
import { formatDateLong, formatDateTime, formatPct, formatRupiah } from "@/lib/format";
import { isAdmin, requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { round2, toNum } from "@/lib/utils";
import { deleteBelanja } from "@/server/actions/belanja";

export const metadata: Metadata = { title: "Rincian Nota Belanja" };

type Props = {
  params: Promise<{ id: string }>;
};

export default async function DetailBelanjaPage({ params }: Props) {
  const session = await requireSession();
  const admin = isAdmin(session);
  const { id: idStr } = await params;
  const id = Number(idStr);
  if (!id || Number.isNaN(id)) notFound();

  const nota = await prisma.belanja.findUnique({
    where: { id_belanja: id },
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
  });

  if (!nota) notFound();

  // Hitung total selisih dari seluruh item
  let totalStandar = 0;
  for (const it of nota.items) {
    const qty = toNum(it.qty);
    const std = toNum(it.harga_standar);
    totalStandar += qty * std;
  }
  const totalAktual = toNum(nota.total);
  const totalSelisih = round2(totalAktual - totalStandar);
  const totalSelisihPct = totalStandar > 0 ? (totalSelisih / totalStandar) * 100 : 0;

  return (
    <div>
      {/* Tombol Kembali & Aksi */}
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href="/belanja" className={buttonClasses("ghost", "sm")}>
          <ArrowLeft /> Kembali ke Daftar Belanja
        </Link>
        <div className="flex items-center gap-2">
          {nota.foto_nota && <FotoNotaModal filename={nota.foto_nota} />}
          <PrintButton label="Cetak Struk" size="sm" />
          <Link href={`/belanja/${nota.id_belanja}/edit`} className={buttonClasses("outline", "sm")}>
            <Pencil /> Ubah
          </Link>
          {admin && (
            <ConfirmDelete
              action={deleteBelanja}
              id={nota.id_belanja}
              title="Hapus Nota Belanja"
              description={`Yakin ingin menghapus nota belanja "${nota.no_nota || `#${nota.id_belanja}`}"? Riwayat item akan ikut terhapus.`}
              confirmLabel="Hapus Nota"
              trigger="button"
            />
          )}
        </div>
      </div>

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
            <h2 className="text-base font-bold text-secondary-900">BUKTI BELANJA HARIAN</h2>
            <p className="font-mono text-xs font-semibold text-secondary-800">
              {nota.no_nota || `NOTA-${nota.id_belanja}`}
            </p>
          </div>
        </div>
      </div>

      <PageHeader
        eyebrow="Rincian Transaksi"
        title={nota.no_nota ? `Nota Belanja: ${nota.no_nota}` : `Nota Belanja #${nota.id_belanja}`}
        description={`Faktur belanja bahan makanan dari ${nota.supplier.nama_supplier}.`}
      />

      {/* Kartu Informasi Transaksi */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-ink-muted">
            <Calendar className="size-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Tanggal Belanja</span>
          </div>
          <p className="mt-2 text-sm font-extrabold text-secondary-900">
            {formatDateLong(nota.tanggal)}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-ink-muted">
            <FileText className="size-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Supplier</span>
          </div>
          <p className="mt-2 text-sm font-extrabold text-secondary-900">{nota.supplier.nama_supplier}</p>
          {nota.supplier.kontak && (
            <p className="text-xs text-ink-muted">{nota.supplier.kontak}</p>
          )}
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-ink-muted">
            <User className="size-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Petugas Pencatat</span>
          </div>
          <p className="mt-2 text-sm font-extrabold text-secondary-900">{nota.dibuat_oleh}</p>
          <p className="text-[11px] text-ink-muted">Dicatat: {formatDateTime(nota.created_at)}</p>
        </Card>

        <Card className="border-primary-200 bg-primary-50/40 p-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-800">
            Total Pembelian
          </span>
          <p className="mt-2 tabular text-xl font-black text-secondary-900">
            {formatRupiah(totalAktual)}
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-xs">
            <span className="text-ink-muted">Selisih vs Std:</span>
            {totalSelisih > 0 ? (
              <span className="font-bold text-accent-700">+{formatPct(totalSelisihPct)}</span>
            ) : totalSelisih < 0 ? (
              <span className="font-bold text-emerald-700">{formatPct(totalSelisihPct)}</span>
            ) : (
              <span className="text-ink-muted">0%</span>
            )}
          </div>
        </Card>
      </div>

      {nota.catatan && (
        <div className="mb-6 rounded-xl border border-line bg-white p-4 text-xs text-ink">
          <span className="font-semibold text-secondary-900">Catatan Belanja: </span>
          {nota.catatan}
        </div>
      )}

      {/* Tabel Rincian Bahan */}
      <Card className="p-4 sm:p-5">
        <CardHeader
          title={`Daftar Bahan Makanan (${nota.items.length} Item)`}
          description="Perbandingan harga satuan aktual pada faktur dengan harga standar yang berlaku."
        />

        <div className="mt-4">
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <TH className="w-12 text-center">No.</TH>
                  <TH>Nama Bahan</TH>
                  <TH>Kategori</TH>
                  <TH className="text-center">Satuan</TH>
                  <TH className="text-right">Qty</TH>
                  <TH className="text-right">Harga Aktual</TH>
                  <TH className="text-right">Harga Standar</TH>
                  <TH className="text-center">Selisih</TH>
                  <TH className="text-right">Subtotal</TH>
                </TR>
              </THead>
              <tbody>
                {nota.items.map((it, idx) => {
                  const qty = toNum(it.qty);
                  const actual = toNum(it.harga_satuan);
                  const std = toNum(it.harga_standar);
                  const subtotal = toNum(it.subtotal);
                  const diff = actual - std;
                  const diffPct = std > 0 ? (diff / std) * 100 : 0;

                  return (
                    <TR key={it.id_item}>
                      <TD className="text-center text-xs text-ink-muted">{idx + 1}</TD>
                      <TD className="font-bold text-secondary-900">{it.bahan.nama_bahan}</TD>
                      <TD>
                        <Badge tone="secondary">{it.bahan.kategori.nama_kategori}</Badge>
                      </TD>
                      <TD className="text-center text-xs text-ink">{it.bahan.satuan.nama_satuan}</TD>
                      <TD className="text-right tabular font-semibold text-secondary-900">
                        {qty.toLocaleString("id-ID")}
                      </TD>
                      <TD className="text-right tabular font-bold text-secondary-900">
                        {formatRupiah(actual)}
                      </TD>
                      <TD className="text-right tabular text-xs text-ink-muted">
                        {formatRupiah(std)}
                      </TD>
                      <TD className="text-center">
                        {diff > 0 ? (
                          <Badge tone="accent">
                            <TrendingUp /> +{formatPct(diffPct, false)}
                          </Badge>
                        ) : diff < 0 ? (
                          <Badge tone="success">
                            <TrendingDown /> {formatPct(diffPct)}
                          </Badge>
                        ) : (
                          <Badge tone="neutral">Sama</Badge>
                        )}
                      </TD>
                      <TD className="text-right tabular font-black text-secondary-900">
                        {formatRupiah(subtotal)}
                      </TD>
                    </TR>
                  );
                })}
              </tbody>
            </Table>
          </TableWrap>
        </div>

        {/* Footer Subtotal */}
        <div className="mt-4 flex flex-col items-end gap-1 border-t border-line pt-4 text-sm">
          <div className="flex w-full max-w-xs justify-between text-xs text-ink-muted">
            <span>Total Standar Acuan:</span>
            <span className="tabular font-medium">{formatRupiah(totalStandar)}</span>
          </div>
          <div className="flex w-full max-w-xs justify-between text-xs">
            <span className="text-ink-muted">Total Selisih (+/-):</span>
            <span
              className={`tabular font-bold ${
                totalSelisih > 0 ? "text-accent-600" : totalSelisih < 0 ? "text-emerald-600" : "text-secondary-900"
              }`}
            >
              {totalSelisih > 0 ? `+${formatRupiah(totalSelisih)}` : formatRupiah(totalSelisih)}
            </span>
          </div>
          <div className="mt-1 flex w-full max-w-xs justify-between border-t border-line/70 pt-2 text-base font-black text-secondary-900">
            <span>Total Belanja:</span>
            <span className="tabular text-primary-600">{formatRupiah(totalAktual)}</span>
          </div>
        </div>

        {/* Tanda Tangan Cetak */}
        <div className="mt-12 hidden grid-cols-3 text-center text-xs print:grid">
          <div>
            <p>Mengetahui,</p>
            <p className="font-semibold">Kepala Instalasi Gizi</p>
            <div className="h-16" />
            <p className="font-bold underline">(.......................................)</p>
          </div>
          <div>
            <p>Penerima Barang,</p>
            <p className="font-semibold">Petugas Gudang Gizi</p>
            <div className="h-16" />
            <p className="font-bold underline">(.......................................)</p>
          </div>
          <div>
            <p>Petugas Belanja,</p>
            <p className="font-semibold">{nota.dibuat_oleh}</p>
            <div className="h-16" />
            <p className="font-bold underline">( {nota.dibuat_oleh} )</p>
          </div>
        </div>
      </Card>
    </div>
  );
}


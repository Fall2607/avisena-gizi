import type { Metadata } from "next";
import { AlertTriangle, History, TrendingDown, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TableWrap, TD, TH, THead, TR } from "@/components/ui/table";
import { TerapkanHargaButton } from "@/features/analisa/terapkan-harga-form";
import { TrenHargaChart } from "@/features/analisa/tren-harga-chart";
import { formatDate, formatDateTime, formatPct, formatRupiah } from "@/lib/format";
import { isAdmin, requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { round2, toNum } from "@/lib/utils";

export const metadata: Metadata = { title: "Analisa Pergerakan Harga" };

export default async function AnalisaHargaPage() {
  const session = await requireSession();
  const admin = isAdmin(session);

  // Ambil semua bahan aktif
  const bahanList = await prisma.bahanMakanan.findMany({
    where: { status_aktif: true },
    include: {
      kategori: true,
      satuan: true,
      itemBelanja: {
        orderBy: { belanja: { tanggal: "desc" } },
        take: 30,
        include: {
          belanja: {
            include: { supplier: true },
          },
        },
      },
    },
    orderBy: { nama_bahan: "asc" },
  });

  // Cari bahan yang harga belanja terakhirnya berbeda dengan harga standar
  const usulanList = bahanList
    .map((b) => {
      const latestItem = b.itemBelanja[0];
      if (!latestItem) return null;

      const std = toNum(b.harga_awal);
      const actual = toNum(latestItem.harga_satuan);
      const diff = round2(actual - std);
      const diffPct = std > 0 ? (diff / std) * 100 : 0;

      return {
        id_bahan: b.id_bahan,
        nama: b.nama_bahan,
        kategori: b.kategori.nama_kategori,
        satuan: b.satuan.nama_satuan,
        standar: std,
        actual,
        diff,
        diffPct,
        tanggal: latestItem.belanja.tanggal,
        no_nota: latestItem.belanja.no_nota,
        id_belanja: latestItem.belanja.id_belanja,
        supplier: latestItem.belanja.supplier.nama_supplier,
      };
    })
    .filter((it): it is NonNullable<typeof it> => it !== null && it.diff !== 0)
    .sort((a, b) => Math.abs(b.diffPct) - Math.abs(a.diffPct));

  // Siapkan data histori per bahan untuk grafik tren (urut berdasarkan tanggal menaik)
  const chartBahanList = bahanList
    .filter((b) => b.itemBelanja.length > 0)
    .map((b) => ({
      id: b.id_bahan,
      nama: b.nama_bahan,
      satuan: b.satuan.nama_satuan,
      kategori: b.kategori.nama_kategori,
      currentStandar: toNum(b.harga_awal),
      history: [...b.itemBelanja]
        .reverse()
        .map((it) => ({
          tanggal: it.belanja.tanggal.toISOString(),
          harga_satuan: toNum(it.harga_satuan),
          harga_standar: toNum(it.harga_standar),
          no_nota: it.belanja.no_nota,
          supplier: it.belanja.supplier.nama_supplier,
        })),
    }));

  // Ambil log riwayat harga standar terbaru
  const riwayatList = await prisma.riwayatHarga.findMany({
    orderBy: { berlaku_at: "desc" },
    take: 30,
    include: {
      bahan: {
        include: { kategori: true, satuan: true },
      },
      belanja: true,
    },
  });

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Monitoring Harga"
        title="Analisa Pergerakan Harga Bahan"
        description="Deteksi fluktuasi harga pasar bahan makanan gizi dan evaluasi penyesuaian harga standar master."
      />

      {/* Usulan Penyesuaian Harga Standar */}
      <Card className="p-4 sm:p-5">
        <CardHeader
          title={
            <div className="flex items-center gap-2">
              <span>Usulan Penyesuaian Harga Standar</span>
              {usulanList.length > 0 && <Badge tone="accent">{usulanList.length} Bahan Berbeda</Badge>}
            </div>
          }
          description="Daftar bahan makanan yang harga pembelian terakhirnya berbeda dari harga standar master. Klik 'Terapkan sbg Standar' untuk memperbarui master data."
        />

        <div className="mt-4">
          {usulanList.length === 0 ? (
            <div className="py-8 text-center text-sm text-ink-muted">
              Seluruh bahan makanan saat ini memiliki harga pembelian terakhir yang selaras dengan harga standar.
            </div>
          ) : (
            <TableWrap>
              <Table>
                <THead>
                  <TR>
                    <TH>Bahan Makanan</TH>
                    <TH>Kategori</TH>
                    <TH className="text-right">Harga Standar</TH>
                    <TH className="text-right">Harga Belanja Terakhir</TH>
                    <TH className="text-center">Perubahan</TH>
                    <TH>Tanggal & Supplier Terakhir</TH>
                    <TH className="text-right">{admin ? "Tindakan" : "Status"}</TH>
                  </TR>
                </THead>
                <tbody>
                  {usulanList.map((u) => (
                    <TR key={u.id_bahan}>
                      <TD className="font-bold text-secondary-900">{u.nama}</TD>
                      <TD>
                        <Badge tone="secondary">{u.kategori}</Badge>
                      </TD>
                      <TD className="text-right tabular text-xs text-ink-muted">
                        {formatRupiah(u.standar)}/{u.satuan}
                      </TD>
                      <TD className="text-right tabular font-black text-secondary-900">
                        {formatRupiah(u.actual)}/{u.satuan}
                      </TD>
                      <TD className="text-center">
                        <Badge tone={u.diff > 0 ? "accent" : "success"}>
                          {u.diff > 0 ? <TrendingUp /> : <TrendingDown />}
                          {formatPct(u.diffPct)} ({u.diff > 0 ? `+${formatRupiah(u.diff)}` : formatRupiah(u.diff)})
                        </Badge>
                      </TD>
                      <TD className="text-xs">
                        <p className="font-semibold text-secondary-900">{formatDate(u.tanggal)}</p>
                        <p className="text-ink-muted">{u.supplier} ({u.no_nota || "Tanpa No. Nota"})</p>
                      </TD>
                      <TD className="text-right">
                        {admin ? (
                          <TerapkanHargaButton
                            idBahan={u.id_bahan}
                            hargaBaru={u.actual}
                            idBelanja={u.id_belanja}
                          />
                        ) : (
                          <span className="badge badge-sm badge-ghost text-xs text-ink-muted">
                            Perlu Verifikasi Admin
                          </span>
                        )}
                      </TD>
                    </TR>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
          )}
        </div>
      </Card>

      {/* Grafik Tren Harga Interaktif */}
      <TrenHargaChart bahanList={chartBahanList} />

      {/* Log Riwayat Seluruh Perubahan Harga */}
      <Card className="p-4 sm:p-5">
        <CardHeader
          title="Log Riwayat Perubahan Harga Standar"
          description="Catatan audit log setiap penyesuaian harga standar yang pernah dilakukan di sistem."
        />

        <div className="mt-4">
          {riwayatList.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">Belum ada riwayat tercatat.</p>
          ) : (
            <TableWrap>
              <Table>
                <THead>
                  <TR>
                    <TH>Waktu Berlaku</TH>
                    <TH>Bahan Makanan</TH>
                    <TH className="text-right">Harga Lama</TH>
                    <TH className="text-right">Harga Baru</TH>
                    <TH className="text-center">Selisih</TH>
                    <TH>Sumber</TH>
                    <TH>Keterangan & Petugas</TH>
                  </TR>
                </THead>
                <tbody>
                  {riwayatList.map((r) => {
                    const lama = r.harga_lama ? toNum(r.harga_lama) : null;
                    const baru = toNum(r.harga_baru);
                    const diff = lama ? baru - lama : 0;
                    const pct = lama ? (diff / lama) * 100 : 0;

                    return (
                      <TR key={r.id_riwayat}>
                        <TD className="text-xs text-ink-muted">{formatDateTime(r.berlaku_at)}</TD>
                        <TD>
                          <span className="font-bold text-secondary-900">{r.bahan.nama_bahan}</span>
                          <span className="ml-1 text-xs text-ink-muted">({r.bahan.satuan.nama_satuan})</span>
                        </TD>
                        <TD className="text-right tabular text-xs text-ink-muted">
                          {lama ? formatRupiah(lama) : "—"}
                        </TD>
                        <TD className="text-right tabular font-black text-secondary-900">
                          {formatRupiah(baru)}
                        </TD>
                        <TD className="text-center">
                          {lama ? (
                            <Badge tone={diff > 0 ? "accent" : diff < 0 ? "success" : "neutral"}>
                              {formatPct(pct)}
                            </Badge>
                          ) : (
                            <Badge tone="neutral">Awal</Badge>
                          )}
                        </TD>
                        <TD>
                          <Badge tone="secondary">{r.sumber}</Badge>
                        </TD>
                        <TD className="text-xs">
                          <p className="font-medium text-secondary-900">{r.keterangan || "—"}</p>
                          <p className="text-[11px] text-ink-muted">Oleh: {r.dibuat_oleh}</p>
                        </TD>
                      </TR>
                    );
                  })}
                </tbody>
              </Table>
            </TableWrap>
          )}
        </div>
      </Card>
    </div>
  );
}


import type { Metadata } from "next";
import { Boxes } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TableWrap, TD, TH, THead, TR } from "@/components/ui/table";
import { SearchInput, UrlSelect } from "@/components/ui/url-filters";
import { BahanDialog, StatusToggle } from "@/features/master/dialogs";
import { RiwayatHargaModal } from "@/features/master/riwayat-modal";
import { formatNumber, formatRupiah } from "@/lib/format";
import { isAdmin, requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toNum } from "@/lib/utils";
import { deleteBahan } from "@/server/actions/master";

export const metadata: Metadata = { title: "Master Bahan Makanan" };

type Props = {
  searchParams: Promise<{ q?: string; kategori?: string; status?: string }>;
};

export default async function BahanPage({ searchParams }: Props) {
  const session = await requireSession();
  const admin = isAdmin(session);
  const { q, kategori, status } = await searchParams;

  const [kategoriList, satuanList] = await Promise.all([
    prisma.kategori.findMany({ orderBy: { nama_kategori: "asc" } }),
    prisma.satuan.findMany({ orderBy: { nama_satuan: "asc" } }),
  ]);

  const whereClause: {
    id_kategori?: number;
    status_aktif?: boolean;
    OR?: Array<{ nama_bahan?: { contains: string; mode: "insensitive" }; kode_bahan?: { contains: string; mode: "insensitive" } }>;
  } = {};

  if (kategori) {
    const kid = Number(kategori);
    if (!Number.isNaN(kid)) whereClause.id_kategori = kid;
  }

  if (status === "aktif") whereClause.status_aktif = true;
  if (status === "nonaktif") whereClause.status_aktif = false;

  if (q) {
    whereClause.OR = [
      { nama_bahan: { contains: q, mode: "insensitive" } },
      { kode_bahan: { contains: q, mode: "insensitive" } },
    ];
  }

  const bahanList = await prisma.bahanMakanan.findMany({
    where: whereClause,
    orderBy: [{ kategori: { nama_kategori: "asc" } }, { nama_bahan: "asc" }],
    include: {
      kategori: true,
      satuan: true,
      riwayatHarga: {
        orderBy: { berlaku_at: "desc" },
        take: 20,
      },
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Master Data"
        title="Bahan Makanan"
        description="Master data bahan makanan gizi, satuan ukuran, dan harga standar yang berlaku."
        actions={
          admin ? (
            <BahanDialog
              mode="create"
              kategori={kategoriList.map((k) => ({ id: k.id_kategori, nama: k.nama_kategori }))}
              satuan={satuanList.map((s) => ({ id: s.id_satuan, nama: s.nama_satuan }))}
            />
          ) : undefined
        }
      />

      <Card className="p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
            <SearchInput placeholder="Cari nama atau kode bahan..." className="w-full sm:w-72" />
            <UrlSelect
              param="kategori"
              allLabel="Semua Kategori"
              options={kategoriList.map((k) => ({
                value: String(k.id_kategori),
                label: k.nama_kategori,
              }))}
              className="w-full sm:w-48"
            />
            <UrlSelect
              param="status"
              allLabel="Semua Status"
              options={[
                { value: "aktif", label: "Aktif Saja" },
                { value: "nonaktif", label: "Nonaktif Saja" },
              ]}
              className="w-full sm:w-36"
            />
          </div>
          <span className="text-xs font-medium text-ink-muted">
            Total {bahanList.length} bahan
          </span>
        </div>

        {bahanList.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="Bahan makanan tidak ditemukan"
            description={
              q || kategori || status
                ? "Coba sesuaikan filter atau kata kunci pencarian Anda."
                : "Belum ada master bahan makanan tersimpan."
            }
          />
        ) : (
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <TH>Kode</TH>
                  <TH>Nama Bahan</TH>
                  <TH>Kategori</TH>
                  <TH>Satuan</TH>
                  <TH className="text-right">Porsi / Satuan</TH>
                  <TH className="text-right tabular font-bold text-secondary-900">
                    Harga Standar
                  </TH>
                  <TH className="text-center">Status</TH>
                  <TH className="text-right">{admin ? "Aksi" : "Riwayat"}</TH>
                </TR>
              </THead>
              <tbody>
                {bahanList.map((b) => {
                  const hargaNum = toNum(b.harga_awal);
                  const porsiNum = b.porsi ? toNum(b.porsi) : null;
                  return (
                    <TR key={b.id_bahan} className={!b.status_aktif ? "opacity-60" : undefined}>
                      <TD className="font-mono text-xs text-ink-muted">{b.kode_bahan || "—"}</TD>
                      <TD className="font-bold text-secondary-900">{b.nama_bahan}</TD>
                      <TD>
                        <Badge tone="secondary">{b.kategori.nama_kategori}</Badge>
                      </TD>
                      <TD className="text-xs text-ink">{b.satuan.nama_satuan}</TD>
                      <TD className="text-right tabular text-xs text-ink">
                        {porsiNum !== null ? `${formatNumber(porsiNum)} porsi` : "—"}
                      </TD>
                      <TD className="text-right tabular font-bold text-secondary-900">
                        {formatRupiah(hargaNum)}
                      </TD>
                      <TD className="text-center">
                        <Badge tone={b.status_aktif ? "success" : "neutral"}>
                          {b.status_aktif ? "Aktif" : "Nonaktif"}
                        </Badge>
                      </TD>
                      <TD className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <RiwayatHargaModal
                            namaBahan={b.nama_bahan}
                            riwayat={b.riwayatHarga.map((r) => ({
                              id_riwayat: r.id_riwayat,
                              harga_lama: r.harga_lama ? toNum(r.harga_lama) : null,
                              harga_baru: toNum(r.harga_baru),
                              sumber: r.sumber,
                              dibuat_oleh: r.dibuat_oleh,
                              keterangan: r.keterangan,
                              berlaku_at: r.berlaku_at.toISOString(),
                            }))}
                          />
                          {admin && (
                            <>
                              <BahanDialog
                                mode="edit"
                                id={b.id_bahan}
                                initial={{
                                  kode_bahan: b.kode_bahan,
                                  nama_bahan: b.nama_bahan,
                                  id_kategori: b.id_kategori,
                                  id_satuan: b.id_satuan,
                                  harga_awal: hargaNum,
                                  porsi: porsiNum,
                                }}
                                kategori={kategoriList.map((k) => ({ id: k.id_kategori, nama: k.nama_kategori }))}
                                satuan={satuanList.map((s) => ({ id: s.id_satuan, nama: s.nama_satuan }))}
                              />
                              <StatusToggle entity="bahan" id={b.id_bahan} active={b.status_aktif} />
                              <ConfirmDelete
                                action={deleteBahan}
                                id={b.id_bahan}
                                title="Hapus Bahan Makanan"
                                description={`Yakin ingin menghapus bahan "${b.nama_bahan}"? Pastikan tidak tercatat dalam riwayat belanja.`}
                              />
                            </>
                          )}
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </tbody>
            </Table>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}


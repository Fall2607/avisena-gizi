import type { Metadata } from "next";
import { Tags } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TableWrap, TD, TH, THead, TR } from "@/components/ui/table";
import { SearchInput } from "@/components/ui/url-filters";
import { KategoriDialog } from "@/features/master/dialogs";
import { isAdmin, requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteKategori } from "@/server/actions/master";

export const metadata: Metadata = { title: "Kategori Bahan Makanan" };

type Props = {
  searchParams: Promise<{ q?: string }>;
};

export default async function KategoriPage({ searchParams }: Props) {
  const session = await requireSession();
  const admin = isAdmin(session);
  const { q } = await searchParams;

  const kategoriList = await prisma.kategori.findMany({
    where: q ? { nama_kategori: { contains: q, mode: "insensitive" } } : undefined,
    orderBy: { nama_kategori: "asc" },
    include: {
      _count: {
        select: { bahanMakanan: true },
      },
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Master Data"
        title="Kategori Bahan"
        description="Pengelompokan bahan makanan untuk mempermudah alokasi dan analisa belanja gizi."
        actions={admin ? <KategoriDialog mode="create" /> : undefined}
      />

      <Card className="p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput placeholder="Cari nama kategori..." className="w-full sm:w-72" />
          <span className="text-xs font-medium text-ink-muted">
            Total {kategoriList.length} kategori
          </span>
        </div>

        {kategoriList.length === 0 ? (
          <EmptyState
            icon={Tags}
            title="Kategori tidak ditemukan"
            description={q ? "Coba ganti kata kunci pencarian Anda." : "Belum ada master kategori tersimpan."}
          />
        ) : (
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <TH>Nama Kategori</TH>
                  <TH>Deskripsi</TH>
                  <TH className="text-center">Jumlah Bahan</TH>
                  {admin && <TH className="text-right">Aksi</TH>}
                </TR>
              </THead>
              <tbody>
                {kategoriList.map((k) => (
                  <TR key={k.id_kategori}>
                    <TD className="font-semibold text-secondary-900">{k.nama_kategori}</TD>
                    <TD className="text-xs text-ink-muted">{k.deskripsi || "—"}</TD>
                    <TD className="text-center">
                      <Badge tone={k._count.bahanMakanan > 0 ? "primary" : "neutral"}>
                        {k._count.bahanMakanan} bahan
                      </Badge>
                    </TD>
                    {admin && (
                      <TD className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <KategoriDialog
                            mode="edit"
                            id={k.id_kategori}
                            initial={{ nama_kategori: k.nama_kategori, deskripsi: k.deskripsi }}
                          />
                          <ConfirmDelete
                            action={deleteKategori}
                            id={k.id_kategori}
                            title="Hapus Kategori"
                            description={`Yakin ingin menghapus kategori "${k.nama_kategori}"? Pastikan tidak ada bahan yang terhubung.`}
                          />
                        </div>
                      </TD>
                    )}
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


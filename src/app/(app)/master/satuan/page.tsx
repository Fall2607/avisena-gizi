import type { Metadata } from "next";
import { Ruler } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TableWrap, TD, TH, THead, TR } from "@/components/ui/table";
import { SearchInput } from "@/components/ui/url-filters";
import { SatuanDialog } from "@/features/master/dialogs";
import { isAdmin, requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteSatuan } from "@/server/actions/master";

export const metadata: Metadata = { title: "Satuan Ukuran" };

type Props = {
  searchParams: Promise<{ q?: string }>;
};

export default async function SatuanPage({ searchParams }: Props) {
  const session = await requireSession();
  const admin = isAdmin(session);
  const { q } = await searchParams;

  const satuanList = await prisma.satuan.findMany({
    where: q ? { nama_satuan: { contains: q, mode: "insensitive" } } : undefined,
    orderBy: { nama_satuan: "asc" },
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
        title="Satuan Ukuran"
        description="Satuan pengukuran berat/volume/kemasan (misal: kg, liter, butir, bungkus)."
        actions={admin ? <SatuanDialog mode="create" /> : undefined}
      />

      <Card className="p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput placeholder="Cari nama satuan..." className="w-full sm:w-72" />
          <span className="text-xs font-medium text-ink-muted">
            Total {satuanList.length} satuan
          </span>
        </div>

        {satuanList.length === 0 ? (
          <EmptyState
            icon={Ruler}
            title="Satuan tidak ditemukan"
            description={q ? "Coba ganti kata kunci pencarian Anda." : "Belum ada master satuan tersimpan."}
          />
        ) : (
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <TH>Nama Satuan</TH>
                  <TH className="text-center">Jumlah Bahan</TH>
                  {admin && <TH className="text-right">Aksi</TH>}
                </TR>
              </THead>
              <tbody>
                {satuanList.map((s) => (
                  <TR key={s.id_satuan}>
                    <TD className="font-semibold text-secondary-900">{s.nama_satuan}</TD>
                    <TD className="text-center">
                      <Badge tone={s._count.bahanMakanan > 0 ? "primary" : "neutral"}>
                        {s._count.bahanMakanan} bahan
                      </Badge>
                    </TD>
                    {admin && (
                      <TD className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <SatuanDialog mode="edit" id={s.id_satuan} initial={{ nama_satuan: s.nama_satuan }} />
                          <ConfirmDelete
                            action={deleteSatuan}
                            id={s.id_satuan}
                            title="Hapus Satuan"
                            description={`Yakin ingin menghapus satuan "${s.nama_satuan}"? Pastikan tidak ada bahan yang menggunakannya.`}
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


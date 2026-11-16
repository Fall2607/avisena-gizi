import type { Metadata } from "next";
import { Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TableWrap, TD, TH, THead, TR } from "@/components/ui/table";
import { SearchInput, UrlSelect } from "@/components/ui/url-filters";
import { StatusToggle, SupplierDialog } from "@/features/master/dialogs";
import { isAdmin, requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteSupplier } from "@/server/actions/master";

export const metadata: Metadata = { title: "Master Supplier" };

type Props = {
  searchParams: Promise<{ q?: string; status?: string }>;
};

export default async function SupplierPage({ searchParams }: Props) {
  const session = await requireSession();
  const admin = isAdmin(session);
  const { q, status } = await searchParams;

  const whereClause: {
    status_aktif?: boolean;
    OR?: Array<{ nama_supplier?: { contains: string; mode: "insensitive" }; kontak?: { contains: string; mode: "insensitive" } }>;
  } = {};

  if (status === "aktif") whereClause.status_aktif = true;
  if (status === "nonaktif") whereClause.status_aktif = false;

  if (q) {
    whereClause.OR = [
      { nama_supplier: { contains: q, mode: "insensitive" } },
      { kontak: { contains: q, mode: "insensitive" } },
    ];
  }

  const suppliers = await prisma.supplier.findMany({
    where: whereClause,
    orderBy: { nama_supplier: "asc" },
    include: {
      _count: {
        select: { belanja: true },
      },
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Master Data"
        title="Supplier Bahan Makanan"
        description="Daftar mitra penyedia bahan makanan dapur gizi RSU Avisena Cimahi."
        actions={admin ? <SupplierDialog mode="create" /> : undefined}
      />

      <Card className="p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
            <SearchInput placeholder="Cari nama supplier / kontak..." className="w-full sm:w-80" />
            <UrlSelect
              param="status"
              allLabel="Semua Status"
              options={[
                { value: "aktif", label: "Aktif Saja" },
                { value: "nonaktif", label: "Nonaktif Saja" },
              ]}
              className="w-full sm:w-44"
            />
          </div>
          <span className="text-xs font-medium text-ink-muted">
            Total {suppliers.length} supplier
          </span>
        </div>

        {suppliers.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="Supplier tidak ditemukan"
            description={q || status ? "Coba ganti filter atau kata kunci pencarian Anda." : "Belum ada master supplier."}
          />
        ) : (
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <TH>Nama Supplier</TH>
                  <TH>Kontak</TH>
                  <TH>Alamat</TH>
                  <TH className="text-center">Status</TH>
                  <TH className="text-center">Total Nota</TH>
                  {admin && <TH className="text-right">Aksi</TH>}
                </TR>
              </THead>
              <tbody>
                {suppliers.map((s) => (
                  <TR key={s.id_supplier} className={!s.status_aktif ? "opacity-60" : undefined}>
                    <TD className="font-semibold text-secondary-900">{s.nama_supplier}</TD>
                    <TD className="text-xs text-ink">{s.kontak || "—"}</TD>
                    <TD className="max-w-xs truncate text-xs text-ink-muted">{s.alamat || "—"}</TD>
                    <TD className="text-center">
                      <Badge tone={s.status_aktif ? "success" : "neutral"}>
                        {s.status_aktif ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </TD>
                    <TD className="text-center">
                      <Badge tone={s._count.belanja > 0 ? "secondary" : "neutral"}>
                        {s._count.belanja} nota
                      </Badge>
                    </TD>
                    {admin && (
                      <TD className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <SupplierDialog
                            mode="edit"
                            id={s.id_supplier}
                            initial={{ nama_supplier: s.nama_supplier, kontak: s.kontak, alamat: s.alamat }}
                          />
                          <StatusToggle entity="supplier" id={s.id_supplier} active={s.status_aktif} />
                          <ConfirmDelete
                            action={deleteSupplier}
                            id={s.id_supplier}
                            title="Hapus Supplier"
                            description={`Yakin ingin menghapus supplier "${s.nama_supplier}"?`}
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


import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { BelanjaForm } from "@/features/belanja/belanja-form";
import { toIsoDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { toNum } from "@/lib/utils";

export const metadata: Metadata = { title: "Ubah Nota Belanja" };

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditBelanjaPage({ params }: Props) {
  const { id: idStr } = await params;
  const id = Number(idStr);
  if (!id || Number.isNaN(id)) notFound();

  const nota = await prisma.belanja.findUnique({
    where: { id_belanja: id },
    include: {
      items: true,
    },
  });

  if (!nota) notFound();

  const [bahanDb, supplierDb] = await Promise.all([
    prisma.bahanMakanan.findMany({
      orderBy: [{ kategori: { nama_kategori: "asc" } }, { nama_bahan: "asc" }],
      include: { kategori: true, satuan: true },
    }),
    prisma.supplier.findMany({
      orderBy: { nama_supplier: "asc" },
    }),
  ]);

  const bahanList = bahanDb.map((b) => ({
    id: b.id_bahan,
    kode: b.kode_bahan,
    nama: b.nama_bahan,
    satuan: b.satuan.nama_satuan,
    kategori: b.kategori.nama_kategori,
    hargaStandar: toNum(b.harga_awal),
  }));

  const supplierList = supplierDb.map((s) => ({
    id: s.id_supplier,
    nama: s.nama_supplier,
    kontak: s.kontak,
  }));

  const initialData = {
    id: nota.id_belanja,
    tanggal: toIsoDate(nota.tanggal),
    id_supplier: nota.id_supplier,
    no_nota: nota.no_nota,
    catatan: nota.catatan,
    foto_nota: nota.foto_nota,
    items: nota.items.map((it) => ({
      id_bahan: it.id_bahan,
      qty: toNum(it.qty),
      harga_satuan: toNum(it.harga_satuan),
      harga_standar: toNum(it.harga_standar),
    })),
  };

  return (
    <div>
      <div className="mb-3">
        <Link href={`/belanja/${nota.id_belanja}`} className={buttonClasses("ghost", "sm")}>
          <ArrowLeft /> Kembali ke Rincian Nota
        </Link>
      </div>

      <PageHeader
        eyebrow="Edit Transaksi"
        title={`Ubah Nota Belanja #${nota.id_belanja}`}
        description={`Mengedit faktur belanja tanggal ${toIsoDate(nota.tanggal)}.`}
      />

      <BelanjaForm
        bahanList={bahanList}
        supplierList={supplierList}
        initialData={initialData}
      />
    </div>
  );
}


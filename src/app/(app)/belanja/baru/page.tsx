import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { BelanjaForm } from "@/features/belanja/belanja-form";
import { prisma } from "@/lib/prisma";
import { toNum } from "@/lib/utils";

export const metadata: Metadata = { title: "Input Belanja Harian" };

export default async function BaruBelanjaPage() {
  const [bahanDb, supplierDb] = await Promise.all([
    prisma.bahanMakanan.findMany({
      where: { status_aktif: true },
      orderBy: [{ kategori: { nama_kategori: "asc" } }, { nama_bahan: "asc" }],
      include: { kategori: true, satuan: true },
    }),
    prisma.supplier.findMany({
      where: { status_aktif: true },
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

  return (
    <div>
      <div className="mb-3">
        <Link href="/belanja" className={buttonClasses("ghost", "sm")}>
          <ArrowLeft /> Kembali ke Daftar Belanja
        </Link>
      </div>

      <PageHeader
        eyebrow="Transaksi Belanja"
        title="Input Nota Belanja Harian"
        description="Catat transaksi belanja bahan makanan gizi per nota/faktur dari supplier."
      />

      <BelanjaForm bahanList={bahanList} supplierList={supplierList} />
    </div>
  );
}


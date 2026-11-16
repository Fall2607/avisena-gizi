/**
 * Seeder Master Data Bahan Makanan RSU Avisena Cimahi (CLEAN VERSION)
 * Hanya memuat master data murni dari ref/masterdata.json:
 * - 4 Kategori (Sayur, Buah, Hewani, Lain Lain)
 * - 6 Satuan Ukuran Baku
 * - 4 Master Supplier Rekanan
 * - 133 Master Bahan Makanan (SY-001 s.d. SY-092, BH-001 s.d. BH-027, HW-001 s.d. HW-011, LL-001 s.d. LL-003)
 * - Riwayat Harga Awal untuk setiap bahan
 *
 * Seluruh transaksi belanja dan histori dummy dibersihkan.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const SEED_USER = "Admin Gizi";

const dec = (n: number) => new Prisma.Decimal(n.toFixed(2));

// Standarisasi penulisan satuan
function standardizeUnit(raw: string): string {
  const s = raw.trim().toLowerCase();
  if (s === "kg") return "kg";
  if (s === "ikat") return "ikat";
  if (s === "ppn" || s === "papan") return "papan";
  if (s === "pcs") return "pcs";
  if (s === "batang") return "batang";
  if (s === "10 lbr" || s === "10 lembar") return "10 lbr";
  return raw.trim();
}

const CATEGORY_META: Record<string, { kode: string; deskripsi: string }> = {
  Sayur: { kode: "SY", deskripsi: "Sayuran segar, jamur, lalapan, daun, dan bumbu dapur" },
  Buah: { kode: "BH", deskripsi: "Buah-buahan segar untuk konsumsi pasien dan staf" },
  Hewani: { kode: "HW", deskripsi: "Daging sapi, ayam, iga, jeroan, dan produk hewani" },
  "Lain Lain": { kode: "LL", deskripsi: "Tahu, tempe, telur, dan bahan pokok lainnya" },
};

const SUPPLIERS = [
  {
    nama: "UD Sayur Segar Lembang",
    kontak: "0812-2034-5561 (Pak Dadang)",
    alamat: "Jl. Raya Lembang No. 112, Bandung Barat",
  },
  {
    nama: "Toko Daging Barokah",
    kontak: "0813-2211-8890 (H. Asep)",
    alamat: "Pasar Atas Baru Cimahi Blok C-14",
  },
  {
    nama: "Pasar Atas Cimahi (Bu Imas)",
    kontak: "0857-2290-1123",
    alamat: "Pasar Atas Cimahi Los B-07",
  },
  {
    nama: "PT Mitra Boga Nusantara",
    kontak: "022-2034567 (Marketing)",
    alamat: "Kawasan Industri Leuwigajah, Cimahi Selatan",
  },
];

async function resetAllData() {
  await prisma.riwayatHarga.deleteMany();
  await prisma.itemBelanja.deleteMany();
  await prisma.belanja.deleteMany();
  await prisma.bahanMakanan.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.kategori.deleteMany();
  await prisma.satuan.deleteMany();
  await prisma.anggaran.deleteMany();
}

type RawItem = {
  No: number;
  PRODUK: string;
  UNIT: string;
  HARGA: number;
};

type MasterJson = Record<string, RawItem[]>;

async function main() {
  console.log("🧹 Membersihkan seluruh database (menghapus riwayat transaksi dummy)...");
  await resetAllData();

  const jsonPath = join(process.cwd(), "ref", "masterdata.json");
  console.log(`📖 Membaca master data murni dari ${jsonPath}...`);
  const rawJson: MasterJson = JSON.parse(readFileSync(jsonPath, "utf8"));

  // 1. Satuan Ukuran
  const unitSet = new Set<string>();
  for (const items of Object.values(rawJson)) {
    for (const it of items) {
      unitSet.add(standardizeUnit(it.UNIT));
    }
  }

  const satuanMap = new Map<string, number>();
  for (const u of unitSet) {
    const created = await prisma.satuan.create({ data: { nama_satuan: u } });
    satuanMap.set(u, created.id_satuan);
  }
  console.log(`✅ ${satuanMap.size} satuan ukuran berhasil dibuat: ${Array.from(satuanMap.keys()).join(", ")}`);

  // 2. Master Supplier
  for (const s of SUPPLIERS) {
    await prisma.supplier.create({
      data: {
        nama_supplier: s.nama,
        kontak: s.kontak,
        alamat: s.alamat,
      },
    });
  }
  console.log(`✅ ${SUPPLIERS.length} master supplier berhasil dibuat`);

  // 3. Kategori dan 133 Master Bahan Makanan
  let totalBahanCount = 0;

  for (const [kategoriNama, items] of Object.entries(rawJson)) {
    const meta = CATEGORY_META[kategoriNama] ?? {
      kode: kategoriNama.slice(0, 2).toUpperCase(),
      deskripsi: `Kategori ${kategoriNama}`,
    };

    const kategoriDb = await prisma.kategori.create({
      data: {
        nama_kategori: kategoriNama,
        deskripsi: meta.deskripsi,
      },
    });

    for (const [idx, item] of items.entries()) {
      const cleanNama = item.PRODUK.trim();
      const stdUnit = standardizeUnit(item.UNIT);
      const idSatuan = satuanMap.get(stdUnit)!;
      const kodeBahan = `${meta.kode}-${String(idx + 1).padStart(3, "0")}`;
      const hargaNominal = item.HARGA >= 0 ? item.HARGA : 0;
      const hargaDec = dec(hargaNominal);

      await prisma.bahanMakanan.create({
        data: {
          kode_bahan: kodeBahan,
          nama_bahan: cleanNama,
          id_kategori: kategoriDb.id_kategori,
          id_satuan: idSatuan,
          harga_awal: hargaDec,
          status_aktif: true,
          riwayatHarga: {
            create: {
              harga_baru: hargaDec,
              sumber: "AWAL",
              dibuat_oleh: SEED_USER,
              keterangan: "Harga standar awal masterdata.json",
            },
          },
        },
      });

      totalBahanCount++;
    }
  }

  console.log(`✅ ${totalBahanCount} bahan makanan berhasil diimpor bersih tanpa transaksi dummy.`);
  console.log("✨ Database kini siap digunakan untuk pencatatan belanja harian riil!");
}

main()
  .catch((e) => {
    console.error("Gagal menjalankan seed:", e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

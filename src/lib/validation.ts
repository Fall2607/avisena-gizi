import { z } from "zod";

const requiredText = (label: string, max = 120) =>
  z.string({ error: `${label} wajib diisi` }).trim().min(1, `${label} wajib diisi`).max(max, `${label} maksimal ${max} karakter`);

const optionalText = (max = 255) => z.string().trim().max(max, `Maksimal ${max} karakter`).optional();

const money = (label: string) =>
  z.coerce
    .number({ error: `${label} harus berupa angka` })
    .min(0, `${label} tidak boleh negatif`)
    .max(9_999_999_999, `${label} terlalu besar`);

export const kategoriSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  nama_kategori: requiredText("Nama kategori", 80),
  deskripsi: optionalText(),
});

export const satuanSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  nama_satuan: requiredText("Nama satuan", 30),
});

export const supplierSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  nama_supplier: requiredText("Nama supplier", 120),
  kontak: optionalText(120),
  alamat: optionalText(255),
});

export const bahanSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  kode_bahan: optionalText(30),
  nama_bahan: requiredText("Nama bahan", 120),
  id_kategori: z.coerce.number({ error: "Pilih kategori" }).int().positive("Pilih kategori"),
  id_satuan: z.coerce.number({ error: "Pilih satuan" }).int().positive("Pilih satuan"),
  harga_awal: money("Harga standar"),
  porsi: z.coerce
    .number({ error: "Porsi harus berupa angka" })
    .positive("Porsi harus lebih dari 0")
    .max(1_000_000, "Porsi terlalu besar")
    .optional(),
  keterangan_harga: optionalText(200),
});

export const anggaranSchema = z.object({
  tahun: z.coerce.number().int().min(2000).max(2100),
  bulan: z.coerce.number().int().min(1).max(12),
  nominal: money("Nominal anggaran"),
  catatan: optionalText(200),
});

export const belanjaItemSchema = z.object({
  id_bahan: z.number().int().positive("Pilih bahan"),
  qty: z.number({ error: "Qty wajib diisi" }).positive("Qty harus lebih dari 0").max(1_000_000),
  harga_satuan: z.number({ error: "Harga wajib diisi" }).min(0, "Harga tidak boleh negatif").max(9_999_999_999),
  update_standar: z.boolean(),
});

export const belanjaSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid"),
  id_supplier: z.coerce.number({ error: "Pilih supplier" }).int().positive("Pilih supplier"),
  no_nota: optionalText(60),
  catatan: optionalText(500),
  hapus_foto: z.enum(["1"]).optional(),
  items: z.array(belanjaItemSchema).min(1, "Tambahkan minimal satu item belanja").max(200),
});

export type BelanjaItemInput = z.infer<typeof belanjaItemSchema>;


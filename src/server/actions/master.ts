"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { failure, success, type ActionState } from "@/lib/action-state";
import { prisma } from "@/lib/prisma";
import { toNum } from "@/lib/utils";
import { bahanSchema, kategoriSchema, satuanSchema, supplierSchema } from "@/lib/validation";
import { formValues, guardAdmin, idSchema, prismaFailure, validationFailure } from "../guard";

// ─── Kategori ────────────────────────────────────────────────────────────────

export async function saveKategori(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;

  const parsed = kategoriSchema.safeParse(formValues(formData, ["id", "nama_kategori", "deskripsi"]));
  if (!parsed.success) return validationFailure(parsed.error);
  const { id, ...data } = parsed.data;

  try {
    const payload = { nama_kategori: data.nama_kategori, deskripsi: data.deskripsi ?? null };
    if (id) await prisma.kategori.update({ where: { id_kategori: id }, data: payload });
    else await prisma.kategori.create({ data: payload });
  } catch (err) {
    return prismaFailure(err);
  }
  revalidatePath("/master", "layout");
  return success(id ? "Kategori diperbarui." : "Kategori ditambahkan.");
}

export async function deleteKategori(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return failure("ID tidak valid.");

  const used = await prisma.bahanMakanan.count({ where: { id_kategori: id.data } });
  if (used > 0) return failure(`Kategori masih dipakai oleh ${used} bahan makanan.`);

  try {
    await prisma.kategori.delete({ where: { id_kategori: id.data } });
  } catch (err) {
    return prismaFailure(err, "Gagal menghapus kategori.");
  }
  revalidatePath("/master", "layout");
  return success("Kategori dihapus.");
}

// ─── Satuan ──────────────────────────────────────────────────────────────────

export async function saveSatuan(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;

  const parsed = satuanSchema.safeParse(formValues(formData, ["id", "nama_satuan"]));
  if (!parsed.success) return validationFailure(parsed.error);
  const { id, nama_satuan } = parsed.data;

  try {
    if (id) await prisma.satuan.update({ where: { id_satuan: id }, data: { nama_satuan } });
    else await prisma.satuan.create({ data: { nama_satuan } });
  } catch (err) {
    return prismaFailure(err);
  }
  revalidatePath("/master", "layout");
  return success(id ? "Satuan diperbarui." : "Satuan ditambahkan.");
}

export async function deleteSatuan(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return failure("ID tidak valid.");

  const used = await prisma.bahanMakanan.count({ where: { id_satuan: id.data } });
  if (used > 0) return failure(`Satuan masih dipakai oleh ${used} bahan makanan.`);

  try {
    await prisma.satuan.delete({ where: { id_satuan: id.data } });
  } catch (err) {
    return prismaFailure(err, "Gagal menghapus satuan.");
  }
  revalidatePath("/master", "layout");
  return success("Satuan dihapus.");
}

// ─── Supplier ────────────────────────────────────────────────────────────────

export async function saveSupplier(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;

  const parsed = supplierSchema.safeParse(formValues(formData, ["id", "nama_supplier", "kontak", "alamat"]));
  if (!parsed.success) return validationFailure(parsed.error);
  const { id, nama_supplier, kontak, alamat } = parsed.data;
  const payload = { nama_supplier, kontak: kontak ?? null, alamat: alamat ?? null };

  try {
    if (id) await prisma.supplier.update({ where: { id_supplier: id }, data: payload });
    else await prisma.supplier.create({ data: payload });
  } catch (err) {
    return prismaFailure(err);
  }
  revalidatePath("/master", "layout");
  return success(id ? "Supplier diperbarui." : "Supplier ditambahkan.");
}

export async function toggleSupplier(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return failure("ID tidak valid.");

  try {
    const current = await prisma.supplier.findUniqueOrThrow({ where: { id_supplier: id.data } });
    await prisma.supplier.update({
      where: { id_supplier: id.data },
      data: { status_aktif: !current.status_aktif },
    });
    revalidatePath("/master", "layout");
    return success(current.status_aktif ? "Supplier dinonaktifkan." : "Supplier diaktifkan kembali.");
  } catch (err) {
    return prismaFailure(err);
  }
}

export async function deleteSupplier(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return failure("ID tidak valid.");

  const used = await prisma.belanja.count({ where: { id_supplier: id.data } });
  if (used > 0) return failure(`Supplier memiliki ${used} nota belanja. Nonaktifkan saja agar riwayat tetap utuh.`);

  try {
    await prisma.supplier.delete({ where: { id_supplier: id.data } });
  } catch (err) {
    return prismaFailure(err, "Gagal menghapus supplier.");
  }
  revalidatePath("/master", "layout");
  return success("Supplier dihapus.");
}

// ─── Bahan Makanan ───────────────────────────────────────────────────────────

export async function saveBahan(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;

  const parsed = bahanSchema.safeParse(
    formValues(formData, [
      "id",
      "kode_bahan",
      "nama_bahan",
      "id_kategori",
      "id_satuan",
      "harga_awal",
      "porsi",
      "keterangan_harga",
    ]),
  );
  if (!parsed.success) return validationFailure(parsed.error);
  const { id, keterangan_harga, harga_awal, porsi, ...data } = parsed.data;
  const harga = new Prisma.Decimal(harga_awal.toFixed(2));
  const porsiDec = porsi != null ? new Prisma.Decimal(porsi.toFixed(2)) : null;
  const actor = guard.session.nama;

  try {
    if (id) {
      await prisma.$transaction(async (tx) => {
        const current = await tx.bahanMakanan.findUniqueOrThrow({ where: { id_bahan: id } });
        await tx.bahanMakanan.update({
          where: { id_bahan: id },
          data: { ...data, kode_bahan: data.kode_bahan ?? null, harga_awal: harga, porsi: porsiDec },
        });
        if (toNum(current.harga_awal) !== harga_awal) {
          await tx.riwayatHarga.create({
            data: {
              id_bahan: id,
              harga_lama: current.harga_awal,
              harga_baru: harga,
              sumber: "MANUAL",
              keterangan: keterangan_harga ?? "Diubah melalui master data",
              dibuat_oleh: actor,
            },
          });
        }
      });
    } else {
      await prisma.bahanMakanan.create({
        data: {
          ...data,
          kode_bahan: data.kode_bahan ?? null,
          harga_awal: harga,
          porsi: porsiDec,
          riwayatHarga: {
            create: { harga_baru: harga, sumber: "AWAL", keterangan: "Harga standar awal", dibuat_oleh: actor },
          },
        },
      });
    }
  } catch (err) {
    return prismaFailure(err);
  }

  revalidatePath("/master", "layout");
  revalidatePath("/analisa-harga");
  return success(id ? "Bahan makanan diperbarui." : "Bahan makanan ditambahkan.");
}

export async function toggleBahan(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return failure("ID tidak valid.");

  try {
    const current = await prisma.bahanMakanan.findUniqueOrThrow({ where: { id_bahan: id.data } });
    await prisma.bahanMakanan.update({
      where: { id_bahan: id.data },
      data: { status_aktif: !current.status_aktif },
    });
    revalidatePath("/master", "layout");
    return success(current.status_aktif ? "Bahan dinonaktifkan." : "Bahan diaktifkan kembali.");
  } catch (err) {
    return prismaFailure(err);
  }
}

export async function deleteBahan(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return failure("ID tidak valid.");

  const used = await prisma.itemBelanja.count({ where: { id_bahan: id.data } });
  if (used > 0) return failure(`Bahan tercatat di ${used} item belanja. Nonaktifkan saja agar riwayat tetap utuh.`);

  try {
    await prisma.bahanMakanan.delete({ where: { id_bahan: id.data } });
  } catch (err) {
    return prismaFailure(err, "Gagal menghapus bahan.");
  }
  revalidatePath("/master", "layout");
  return success("Bahan makanan dihapus.");
}


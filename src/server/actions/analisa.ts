"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { failure, success, type ActionState } from "@/lib/action-state";
import { prisma } from "@/lib/prisma";
import { guardAdmin, idSchema, prismaFailure } from "../guard";

export async function applyHargaTerakhir(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;
  const user = guard.session.nama;

  const id = idSchema.safeParse(formData.get("id_bahan"));
  if (!id.success) return failure("ID bahan makanan tidak valid.");

  const rawHarga = formData.get("harga_baru");
  const hargaBaru = Number(rawHarga);
  if (!Number.isFinite(hargaBaru) || hargaBaru <= 0) {
    return failure("Harga baru tidak valid.");
  }

  const rawBelanjaId = formData.get("id_belanja");
  const idBelanja = rawBelanjaId ? Number(rawBelanjaId) : null;

  try {
    const bahan = await prisma.bahanMakanan.findUniqueOrThrow({
      where: { id_bahan: id.data },
    });

    const hargaDec = new Prisma.Decimal(hargaBaru.toFixed(2));

    await prisma.$transaction([
      prisma.bahanMakanan.update({
        where: { id_bahan: id.data },
        data: { harga_awal: hargaDec },
      }),
      prisma.riwayatHarga.create({
        data: {
          id_bahan: id.data,
          harga_lama: bahan.harga_awal,
          harga_baru: hargaDec,
          sumber: "BELANJA",
          id_belanja: idBelanja,
          dibuat_oleh: user,
          keterangan: "Diterapkan dari harga belanja terbaru melalui Analisa Harga",
          berlaku_at: new Date(),
        },
      }),
    ]);
  } catch (err) {
    return prismaFailure(err, "Gagal memperbarui harga standar.");
  }

  revalidatePath("/analisa-harga");
  revalidatePath("/master/bahan");
  revalidatePath("/dashboard");
  return success("Harga standar berhasil diperbarui dari harga belanja terbaru.");
}


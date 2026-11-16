"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { failure, success, type ActionState } from "@/lib/action-state";
import { prisma } from "@/lib/prisma";
import { parseIsoDate } from "@/lib/dates";
import { round2, toNum } from "@/lib/utils";
import { belanjaSchema, type BelanjaItemInput } from "@/lib/validation";
import { guardAdmin, guardSession, idSchema, prismaFailure, validationFailure } from "../guard";
import { deleteNotaFile, saveNotaFile } from "../storage";

export async function saveBelanja(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardSession();
  if (!guard.ok) return guard.state;
  const user = guard.session.nama;

  // Parsing JSON items dari form
  let parsedItems: unknown = [];
  try {
    const rawItems = formData.get("items_json");
    if (typeof rawItems === "string") {
      parsedItems = JSON.parse(rawItems);
    }
  } catch {
    return failure("Format daftar item belanja tidak valid.");
  }

  const raw = {
    id: formData.get("id") ? Number(formData.get("id")) : undefined,
    tanggal: formData.get("tanggal")?.toString().trim() ?? "",
    id_supplier: formData.get("id_supplier") ? Number(formData.get("id_supplier")) : undefined,
    no_nota: formData.get("no_nota")?.toString().trim() || undefined,
    catatan: formData.get("catatan")?.toString().trim() || undefined,
    hapus_foto: formData.get("hapus_foto") === "1" ? ("1" as const) : undefined,
    items: parsedItems,
  };

  const parsed = belanjaSchema.safeParse(raw);
  if (!parsed.success) return validationFailure(parsed.error);

  const { id, tanggal, id_supplier, no_nota, catatan, hapus_foto, items } = parsed.data;

  // Tangani file foto nota
  const fileFoto = formData.get("foto_file");
  let newFotoFilename: string | null = null;
  if (fileFoto instanceof File && fileFoto.size > 0) {
    try {
      newFotoFilename = await saveNotaFile(fileFoto);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Gagal mengunggah foto nota.";
      return failure(msg);
    }
  }

  try {
    const tanggalDate = parseIsoDate(tanggal);

    // Ambil harga standar terkini untuk seluruh item yang diinput
    const bahanIds = [...new Set(items.map((it) => it.id_bahan))];
    const bahanDbList = await prisma.bahanMakanan.findMany({
      where: { id_bahan: { in: bahanIds } },
      select: { id_bahan: true, nama_bahan: true, harga_awal: true },
    });
    const bahanMap = new Map(bahanDbList.map((b) => [b.id_bahan, b]));

    // Validasi kelengkapan bahan
    for (const item of items) {
      if (!bahanMap.has(item.id_bahan)) {
        return failure(`Bahan dengan ID ${item.id_bahan} tidak ditemukan di master data.`);
      }
    }

    // Hitung subtotal dan total
    let totalNominal = 0;
    const preparedItems = items.map((it) => {
      const b = bahanMap.get(it.id_bahan)!;
      const hargaStandar = toNum(b.harga_awal);
      const subtotal = round2(it.qty * it.harga_satuan);
      totalNominal += subtotal;

      return {
        id_bahan: it.id_bahan,
        qty: new Prisma.Decimal(it.qty.toFixed(2)),
        harga_satuan: new Prisma.Decimal(it.harga_satuan.toFixed(2)),
        harga_standar: new Prisma.Decimal(hargaStandar.toFixed(2)),
        subtotal: new Prisma.Decimal(subtotal.toFixed(2)),
        update_standar: it.update_standar,
        old_standar: b.harga_awal,
        actual_price: it.harga_satuan,
      };
    });

    const totalDec = new Prisma.Decimal(round2(totalNominal).toFixed(2));

    await prisma.$transaction(async (tx) => {
      let currentNota: { foto_nota: string | null } | null = null;

      if (id) {
        currentNota = await tx.belanja.findUnique({
          where: { id_belanja: id },
          select: { foto_nota: true },
        });

        // Tentukan foto nota yang disimpan
        let finalFoto = currentNota?.foto_nota ?? null;
        if (newFotoFilename) {
          finalFoto = newFotoFilename;
        } else if (hapus_foto === "1") {
          finalFoto = null;
        }

        // Hapus item lama sebelum membuat ulang
        await tx.itemBelanja.deleteMany({ where: { id_belanja: id } });

        // Update header belanja
        await tx.belanja.update({
          where: { id_belanja: id },
          data: {
            tanggal: tanggalDate,
            id_supplier,
            no_nota: no_nota ?? null,
            catatan: catatan ?? null,
            foto_nota: finalFoto,
            total: totalDec,
            dibuat_oleh: user,
            items: {
              create: preparedItems.map((p) => ({
                id_bahan: p.id_bahan,
                qty: p.qty,
                harga_satuan: p.harga_satuan,
                harga_standar: p.harga_standar,
                subtotal: p.subtotal,
              })),
            },
          },
        });

        // Hapus file fisik foto lama jika diganti atau dihapus
        if ((newFotoFilename || hapus_foto === "1") && currentNota?.foto_nota) {
          await deleteNotaFile(currentNota.foto_nota);
        }
      } else {
        // Buat transaksi belanja baru
        const created = await tx.belanja.create({
          data: {
            tanggal: tanggalDate,
            id_supplier,
            no_nota: no_nota ?? null,
            catatan: catatan ?? null,
            foto_nota: newFotoFilename,
            total: totalDec,
            dibuat_oleh: user,
            items: {
              create: preparedItems.map((p) => ({
                id_bahan: p.id_bahan,
                qty: p.qty,
                harga_satuan: p.harga_satuan,
                harga_standar: p.harga_standar,
                subtotal: p.subtotal,
              })),
            },
          },
        });

        // Update harga standar master untuk item yang dicentang
        for (const p of preparedItems) {
          if (p.update_standar) {
            const newDec = new Prisma.Decimal(p.actual_price.toFixed(2));
            await tx.bahanMakanan.update({
              where: { id_bahan: p.id_bahan },
              data: { harga_awal: newDec },
            });

            await tx.riwayatHarga.create({
              data: {
                id_bahan: p.id_bahan,
                harga_lama: p.old_standar,
                harga_baru: newDec,
                sumber: "BELANJA",
                id_belanja: created.id_belanja,
                dibuat_oleh: user,
                keterangan: `Diperbarui otomatis saat input nota belanja (${no_nota || "Tanpa No. Nota"})`,
                berlaku_at: tanggalDate,
              },
            });
          }
        }
      }
    });
  } catch (err) {
    if (newFotoFilename) {
      await deleteNotaFile(newFotoFilename);
    }
    return prismaFailure(err, "Gagal menyimpan nota belanja.");
  }

  revalidatePath("/belanja");
  revalidatePath("/dashboard");
  revalidatePath("/analisa-harga");
  revalidatePath("/master/bahan");

  return success(id ? "Nota belanja berhasil diperbarui." : "Nota belanja berhasil disimpan.");
}

export async function deleteBelanja(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;

  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return failure("ID nota belanja tidak valid.");

  try {
    const nota = await prisma.belanja.findUnique({
      where: { id_belanja: id.data },
      select: { foto_nota: true },
    });

    if (nota?.foto_nota) {
      await deleteNotaFile(nota.foto_nota);
    }

    await prisma.belanja.delete({
      where: { id_belanja: id.data },
    });
  } catch (err) {
    return prismaFailure(err, "Gagal menghapus nota belanja.");
  }

  revalidatePath("/belanja");
  revalidatePath("/dashboard");
  revalidatePath("/analisa-harga");
  return success("Nota belanja berhasil dihapus.");
}


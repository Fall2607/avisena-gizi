"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { failure, success, type ActionState } from "@/lib/action-state";
import { prisma } from "@/lib/prisma";
import { anggaranSchema } from "@/lib/validation";
import { formValues, guardAdmin, prismaFailure, validationFailure } from "../guard";

export async function saveAnggaran(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;

  const parsed = anggaranSchema.safeParse(formValues(formData, ["tahun", "bulan", "nominal", "catatan"]));
  if (!parsed.success) return validationFailure(parsed.error);

  const { tahun, bulan, nominal, catatan } = parsed.data;
  const dec = new Prisma.Decimal(nominal.toFixed(2));

  try {
    await prisma.anggaran.upsert({
      where: { tahun_bulan: { tahun, bulan } },
      create: { tahun, bulan, nominal: dec, catatan: catatan ?? null },
      update: { nominal: dec, catatan: catatan ?? null },
    });
  } catch (err) {
    return prismaFailure(err, "Gagal menyimpan anggaran.");
  }

  revalidatePath("/anggaran");
  revalidatePath("/dashboard");
  return success("Anggaran berhasil diperbarui.");
}

const bulkSchema = z.object({
  tahun: z.coerce.number().int().min(2000).max(2100),
  nominal: z.coerce.number().min(0, "Nominal tidak boleh negatif"),
  catatan: z.string().trim().max(200).optional(),
});

export async function bulkSetAnggaran(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await guardAdmin();
  if (!guard.ok) return guard.state;

  const parsed = bulkSchema.safeParse(formValues(formData, ["tahun", "nominal", "catatan"]));
  if (!parsed.success) return validationFailure(parsed.error);

  const { tahun, nominal, catatan } = parsed.data;
  const dec = new Prisma.Decimal(nominal.toFixed(2));

  try {
    await prisma.$transaction(
      Array.from({ length: 12 }, (_, i) => {
        const bulan = i + 1;
        return prisma.anggaran.upsert({
          where: { tahun_bulan: { tahun, bulan } },
          create: { tahun, bulan, nominal: dec, catatan: catatan ?? null },
          update: { nominal: dec, catatan: catatan ?? null },
        });
      })
    );
  } catch (err) {
    return prismaFailure(err, "Gagal memperbarui anggaran setahun.");
  }

  revalidatePath("/anggaran");
  revalidatePath("/dashboard");
  return success(`Anggaran seluruh bulan tahun ${tahun} berhasil diset.`);
}


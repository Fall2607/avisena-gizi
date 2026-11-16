import "server-only";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { failure, type ActionState } from "@/lib/action-state";
import { getSession, isAdmin, type Session } from "@/lib/auth";

type Guard = { ok: true; session: Session } | { ok: false; state: ActionState };

export async function guardSession(): Promise<Guard> {
  const session = await getSession();
  if (!session) return { ok: false, state: failure("Sesi berakhir. Silakan login kembali.") };
  return { ok: true, session };
}

export async function guardAdmin(): Promise<Guard> {
  const guard = await guardSession();
  if (!guard.ok) return guard;
  if (!isAdmin(guard.session)) {
    return { ok: false, state: failure("Hanya Admin yang dapat mengubah data ini.") };
  }
  return guard;
}

/** Ambil nilai string dari FormData; string kosong → undefined. */
export function formValues<K extends string>(formData: FormData, keys: readonly K[]): Record<K, string | undefined> {
  const out = {} as Record<K, string | undefined>;
  for (const key of keys) {
    const v = formData.get(key);
    out[key] = typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
  }
  return out;
}

export function validationFailure(error: z.ZodError): ActionState {
  const { fieldErrors } = z.flattenError(error);
  return failure("Periksa kembali isian form.", fieldErrors as Record<string, string[] | undefined>);
}

/** Terjemahkan error Prisma umum menjadi pesan ramah pengguna. */
export function prismaFailure(err: unknown, fallback = "Gagal menyimpan data."): ActionState {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      const target = Array.isArray(err.meta?.target) ? (err.meta.target as string[]).join(", ") : "data";
      return failure(`Data dengan ${target.replaceAll("_", " ")} yang sama sudah ada.`);
    }
    if (err.code === "P2025") return failure("Data tidak ditemukan atau sudah dihapus.");
    if (err.code === "P2003") return failure("Data masih dipakai oleh data lain.");
  }
  console.error(err);
  return failure(fallback);
}

export const idSchema = z.coerce.number().int().positive();


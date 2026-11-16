import "server-only";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? "storage/nota";

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export async function saveNotaFile(file: File): Promise<string> {
  const ext = ALLOWED_MIME[file.type];
  if (!ext) {
    throw new Error("Format foto nota harus berupa JPG, PNG, atau WebP.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Ukuran foto nota maksimal 5 MB.");
  }

  const dir = join(process.cwd(), UPLOAD_DIR);
  await mkdir(dir, { recursive: true });

  const filename = `nota_${Date.now()}_${randomBytes(4).toString("hex")}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(join(dir, filename), buffer);

  return filename;
}

export async function deleteNotaFile(filename: string | null | undefined): Promise<void> {
  if (!filename) return;
  // Sanitasi filename mencegah path traversal
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "");
  if (!safeName) return;

  const fullPath = join(process.cwd(), UPLOAD_DIR, safeName);
  try {
    await unlink(fullPath);
  } catch {
    // Abaikan jika file memang sudah tidak ada
  }
}


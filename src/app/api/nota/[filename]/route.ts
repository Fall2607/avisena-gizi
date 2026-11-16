import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { requireSession } from "@/lib/auth";

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? "storage/nota";

const MIME_MAP: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  // Hanya user yang telah login yang dapat melihat foto nota
  try {
    await requireSession();
  } catch {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { filename } = await params;
  const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, "");
  if (!safeFilename) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const ext = safeFilename.split(".").pop()?.toLowerCase() ?? "";
  const contentType = MIME_MAP[ext] || "application/octet-stream";

  try {
    const filePath = join(process.cwd(), UPLOAD_DIR, safeFilename);
    const data = await readFile(filePath);

    return new NextResponse(data, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=86400, immutable",
      },
    });
  } catch {
    return new NextResponse("Not Found", { status: 404 });
  }
}


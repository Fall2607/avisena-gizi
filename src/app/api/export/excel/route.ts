import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { requireSession } from "@/lib/auth";
import { rangeToPrisma, resolveRange } from "@/lib/dates";
import { formatDate, formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { round2, toNum } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    await requireSession();
  } catch {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;
  const supplierId = searchParams.get("supplier") ? Number(searchParams.get("supplier")) : undefined;
  const kategoriId = searchParams.get("kategori") ? Number(searchParams.get("kategori")) : undefined;

  const range = resolveRange({ from, to }, "bulan-ini");
  const dateFilter = rangeToPrisma(range);

  // Ambil data transaksi
  const belanjaList = await prisma.belanja.findMany({
    where: {
      tanggal: dateFilter,
      id_supplier: supplierId,
      ...(kategoriId
        ? { items: { some: { bahan: { id_kategori: kategoriId } } } }
        : {}),
    },
    orderBy: [{ tanggal: "asc" }, { id_belanja: "asc" }],
    include: {
      supplier: true,
      items: {
        where: kategoriId ? { bahan: { id_kategori: kategoriId } } : undefined,
        include: {
          bahan: {
            include: { kategori: true, satuan: true },
          },
        },
      },
    },
  });

  // Buat workbook Excel
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "RSU Avisena Cimahi - Instalasi Gizi";
  workbook.created = new Date();

  // ─────────────────────────────────────────────
  // SHEET 1: Rincian Item Belanja
  // ─────────────────────────────────────────────
  const wsItems = workbook.addWorksheet("Rincian Item Belanja");

  // Title block
  wsItems.mergeCells("A1:I1");
  wsItems.getCell("A1").value = "RSU AVISENA CIMAHI - INSTALASI GIZI";
  wsItems.getCell("A1").font = { name: "Arial", size: 14, bold: true, color: { argb: "FF1B5299" } };

  wsItems.mergeCells("A2:I2");
  wsItems.getCell("A2").value = `LAPORAN BELANJA BAHAN MAKANAN (${range.from} s.d. ${range.to})`;
  wsItems.getCell("A2").font = { name: "Arial", size: 11, bold: true, color: { argb: "FF00A99D" } };

  wsItems.addRow([]); // Blank row 3

  // Header row
  const headerRow = wsItems.addRow([
    "Tanggal",
    "No. Nota",
    "Supplier",
    "Bahan Makanan",
    "Kategori",
    "Qty",
    "Satuan",
    "Harga Satuan (Rp)",
    "Subtotal (Rp)",
  ]);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1B5299" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center" };
  });

  let totalKeseluruhan = 0;

  for (const b of belanjaList) {
    for (const it of b.items) {
      const qty = toNum(it.qty);
      const harga = toNum(it.harga_satuan);
      const subtotal = toNum(it.subtotal);
      totalKeseluruhan += subtotal;

      const r = wsItems.addRow([
        formatDate(b.tanggal),
        b.no_nota || `#${b.id_belanja}`,
        b.supplier.nama_supplier,
        it.bahan.nama_bahan,
        it.bahan.kategori.nama_kategori,
        qty,
        it.bahan.satuan.nama_satuan,
        harga,
        subtotal,
      ]);

      r.getCell(6).numFmt = "#,##0.00";
      r.getCell(8).numFmt = "#,##0";
      r.getCell(9).numFmt = "#,##0";
    }
  }

  // Baris Total
  const totalRow = wsItems.addRow(["TOTAL", "", "", "", "", "", "", "", totalKeseluruhan]);
  totalRow.font = { bold: true };
  totalRow.getCell(9).numFmt = "#,##0";
  wsItems.mergeCells(`A${totalRow.number}:H${totalRow.number}`);
  totalRow.getCell(1).alignment = { horizontal: "right" };
  totalRow.eachCell((cell) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE6F7F6" },
    };
  });

  // Atur lebar kolom otomatis
  wsItems.columns.forEach((col) => {
    let maxLen = 12;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const len = cell.value ? String(cell.value).length : 0;
      if (len > maxLen) maxLen = len;
    });
    col.width = Math.min(maxLen + 3, 35);
  });

  // ─────────────────────────────────────────────
  // SHEET 2: Rekap per Bahan Makanan
  // ─────────────────────────────────────────────
  const wsBahan = workbook.addWorksheet("Rekap per Bahan");
  const aggMap = new Map<
    number,
    { nama: string; kategori: string; satuan: string; totalQty: number; totalNominal: number }
  >();

  for (const b of belanjaList) {
    for (const it of b.items) {
      const cur = aggMap.get(it.id_bahan) ?? {
        nama: it.bahan.nama_bahan,
        kategori: it.bahan.kategori.nama_kategori,
        satuan: it.bahan.satuan.nama_satuan,
        totalQty: 0,
        totalNominal: 0,
      };
      cur.totalQty += toNum(it.qty);
      cur.totalNominal += toNum(it.subtotal);
      aggMap.set(it.id_bahan, cur);
    }
  }

  wsBahan.addRow(["REKAP PENGELUARAN PER BAHAN MAKANAN"]);
  wsBahan.getCell("A1").font = { bold: true, size: 12, color: { argb: "FF1B5299" } };
  wsBahan.addRow([]);

  const hBahan = wsBahan.addRow([
    "Nama Bahan",
    "Kategori",
    "Satuan",
    "Total Kuantitas",
    "Rata-rata Harga",
    "Total Pengeluaran (Rp)",
  ]);
  hBahan.font = { bold: true, color: { argb: "FFFFFFFF" } };
  hBahan.eachCell((c) => {
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF00A99D" } };
  });

  const sortedBahan = Array.from(aggMap.values()).sort((a, b) => b.totalNominal - a.totalNominal);
  for (const item of sortedBahan) {
    const avg = item.totalQty > 0 ? item.totalNominal / item.totalQty : 0;
    const r = wsBahan.addRow([
      item.nama,
      item.kategori,
      item.satuan,
      item.totalQty,
      avg,
      item.totalNominal,
    ]);
    r.getCell(4).numFmt = "#,##0.00";
    r.getCell(5).numFmt = "#,##0";
    r.getCell(6).numFmt = "#,##0";
  }

  wsBahan.columns.forEach((col) => {
    let maxLen = 14;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const len = cell.value ? String(cell.value).length : 0;
      if (len > maxLen) maxLen = len;
    });
    col.width = Math.min(maxLen + 3, 35);
  });

  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Laporan_Belanja_Gizi_${range.from}_sd_${range.to}.xlsx"`,
    },
  });
}


import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, PiggyBank, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TableWrap, TD, TH, THead, TR } from "@/components/ui/table";
import { BulkAnggaranDialog, EditAnggaranDialog } from "@/features/anggaran/anggaran-dialogs";
import { formatCompact, formatPct, formatRupiah, NAMA_BULAN } from "@/lib/format";
import { isAdmin, requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cn, toNum } from "@/lib/utils";

export const metadata: Metadata = { title: "Anggaran Belanja Gizi" };

type Props = {
  searchParams: Promise<{ tahun?: string }>;
};

export default async function AnggaranPage({ searchParams }: Props) {
  const session = await requireSession();
  if (!isAdmin(session)) {
    redirect("/dashboard");
  }

  const { tahun: tahunParam } = await searchParams;
  const currentYear = new Date().getUTCFullYear();
  const tahun = tahunParam ? Number(tahunParam) || currentYear : currentYear;

  const startOfYear = new Date(Date.UTC(tahun, 0, 1));
  const endOfYear = new Date(Date.UTC(tahun, 11, 31, 23, 59, 59, 999));

  const [anggaranList, belanjaList] = await Promise.all([
    prisma.anggaran.findMany({
      where: { tahun },
      orderBy: { bulan: "asc" },
    }),
    prisma.belanja.findMany({
      where: {
        tanggal: { gte: startOfYear, lte: endOfYear },
      },
      select: { tanggal: true, total: true },
    }),
  ]);

  // Kelompokkan realisasi belanja per bulan (1 - 12)
  const realisasiPerBulan = new Map<number, number>();
  for (const b of belanjaList) {
    const m = b.tanggal.getUTCMonth() + 1;
    const current = realisasiPerBulan.get(m) ?? 0;
    realisasiPerBulan.set(m, current + toNum(b.total));
  }

  const anggaranMap = new Map(anggaranList.map((a) => [a.bulan, a]));

  // Buat array 12 bulan
  const monthsData = Array.from({ length: 12 }, (_, i) => {
    const bulan = i + 1;
    const ang = anggaranMap.get(bulan);
    const nominalAnggaran = ang ? toNum(ang.nominal) : 0;
    const realisasi = realisasiPerBulan.get(bulan) ?? 0;
    const sisa = nominalAnggaran - realisasi;
    const pct = nominalAnggaran > 0 ? (realisasi / nominalAnggaran) * 100 : 0;
    const isOver = nominalAnggaran > 0 && realisasi > nominalAnggaran;

    return {
      bulan,
      namaBulan: NAMA_BULAN[i],
      nominalAnggaran,
      realisasi,
      sisa,
      pct,
      isOver,
      catatan: ang?.catatan ?? null,
    };
  });

  const totalAnggaran = monthsData.reduce((acc, m) => acc + m.nominalAnggaran, 0);
  const totalRealisasi = monthsData.reduce((acc, m) => acc + m.realisasi, 0);
  const totalSisa = totalAnggaran - totalRealisasi;
  const totalPct = totalAnggaran > 0 ? (totalRealisasi / totalAnggaran) * 100 : 0;

  return (
    <div>
      <PageHeader
        eyebrow="Manajemen Keuangan"
        title="Anggaran Belanja Gizi"
        description="Kelola pagu anggaran bulanan dan pantau tingkat penyerapan belanja bahan makanan gizi."
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-line bg-white p-1 shadow-xs">
              <Link
                href={`/anggaran?tahun=${tahun - 1}`}
                className={cn(buttonClasses("ghost", "icon-sm"), "size-8")}
                aria-label={`Tahun ${tahun - 1}`}
              >
                <ChevronLeft />
              </Link>
              <span className="px-3 font-bold text-secondary-900">{tahun}</span>
              <Link
                href={`/anggaran?tahun=${tahun + 1}`}
                className={cn(buttonClasses("ghost", "icon-sm"), "size-8")}
                aria-label={`Tahun ${tahun + 1}`}
              >
                <ChevronRight />
              </Link>
            </div>
            <BulkAnggaranDialog tahun={tahun} />
          </div>
        }
      />

      {/* KPI Ringkasan Tahunan */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-semibold text-ink-muted">Total Anggaran {tahun}</p>
          <p className="mt-1 text-2xl font-black text-secondary-900">{formatRupiah(totalAnggaran)}</p>
          <p className="mt-1 text-[11px] text-ink-muted">Pagu setahun (12 bulan)</p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold text-ink-muted">Total Realisasi Belanja</p>
          <p className="mt-1 text-2xl font-black text-primary-600">{formatRupiah(totalRealisasi)}</p>
          <p className="mt-1 text-[11px] text-ink-muted">Realisasi belanja bahan makanan</p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold text-ink-muted">Sisa Anggaran</p>
          <p className={cn("mt-1 text-2xl font-black", totalSisa >= 0 ? "text-secondary-900" : "text-red-600")}>
            {formatRupiah(totalSisa)}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            {totalSisa >= 0 ? "Saldo tersedia" : "Defisit dari anggaran"}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold text-ink-muted">Persentase Penyerapan</p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className={cn("text-2xl font-black", totalPct > 100 ? "text-accent-600" : "text-secondary-900")}>
              {formatPct(totalPct, false)}
            </p>
            {totalPct > 100 ? (
              <Badge tone="danger">Over Budget</Badge>
            ) : (
              <Badge tone="success">Terkendali</Badge>
            )}
          </div>
          <div className="mt-2 w-full">
            <progress
              className={cn(
                "progress w-full h-2",
                totalPct > 100 ? "progress-warning" : "progress-primary"
              )}
              value={Math.min(totalPct, 100)}
              max="100"
            />
          </div>
        </Card>
      </div>

      {/* Tabel 12 Bulan */}
      <Card className="p-4 sm:p-5">
        <CardHeader
          title={`Rincian Anggaran & Penyerapan ${tahun}`}
          description="Klik ikon pensil di setiap baris untuk mengubah nominal anggaran bulan bersangkutan."
        />
        <div className="mt-4">
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <TH>Bulan</TH>
                  <TH className="text-right">Pagu Anggaran</TH>
                  <TH className="text-right">Realisasi Belanja</TH>
                  <TH className="text-right">Sisa Anggaran</TH>
                  <TH className="w-48">Penyerapan</TH>
                  <TH className="text-center">Status</TH>
                  <TH className="text-right">Aksi</TH>
                </TR>
              </THead>
              <tbody>
                {monthsData.map((m) => (
                  <TR key={m.bulan}>
                    <TD className="font-bold text-secondary-900">{m.namaBulan}</TD>
                    <TD className="text-right tabular font-semibold text-secondary-800">
                      {m.nominalAnggaran > 0 ? formatRupiah(m.nominalAnggaran) : "—"}
                    </TD>
                    <TD className="text-right tabular font-bold text-primary-700">
                      {m.realisasi > 0 ? formatRupiah(m.realisasi) : "—"}
                    </TD>
                    <TD
                      className={cn(
                        "text-right tabular font-medium",
                        m.sisa >= 0 ? "text-secondary-900" : "text-red-600 font-bold"
                      )}
                    >
                      {formatRupiah(m.sisa)}
                    </TD>
                    <TD>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className={m.isOver ? "text-red-600" : "text-secondary-800"}>
                            {formatPct(m.pct, false)}
                          </span>
                          <span className="text-[11px] text-ink-muted">
                            {formatCompact(m.realisasi)} / {formatCompact(m.nominalAnggaran)}
                          </span>
                        </div>
                        <progress
                          className={cn(
                            "progress w-full h-1.5",
                            m.isOver ? "progress-error" : m.pct > 80 ? "progress-warning" : "progress-primary"
                          )}
                          value={Math.min(m.pct, 100)}
                          max="100"
                        />
                      </div>
                    </TD>
                    <TD className="text-center">
                      {m.nominalAnggaran === 0 ? (
                        <Badge tone="neutral">Belum diset</Badge>
                      ) : m.isOver ? (
                        <Badge tone="danger">
                          <AlertCircle /> Over
                        </Badge>
                      ) : m.realisasi > 0 ? (
                        <Badge tone="success">
                          <CheckCircle2 /> Sesuai
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Belum ada belanja</Badge>
                      )}
                    </TD>
                    <TD className="text-right">
                      <EditAnggaranDialog
                        tahun={tahun}
                        bulan={m.bulan}
                        currentNominal={m.nominalAnggaran}
                        currentCatatan={m.catatan}
                      />
                    </TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          </TableWrap>
        </div>
      </Card>
    </div>
  );
}


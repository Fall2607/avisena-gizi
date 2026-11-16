"use client";

import { useState } from "react";
import { History, TrendingDown, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Table, TableWrap, TD, TH, THead, TR } from "@/components/ui/table";
import { formatDate, formatDateTime, formatPct, formatRupiah } from "@/lib/format";

type RiwayatItem = {
  id_riwayat: number;
  harga_lama: number | null;
  harga_baru: number;
  sumber: string;
  dibuat_oleh: string;
  keterangan: string | null;
  berlaku_at: string;
};

export function RiwayatHargaModal({
  namaBahan,
  riwayat,
}: {
  namaBahan: string;
  riwayat: RiwayatItem[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setOpen(true)}
        aria-label={`Riwayat harga ${namaBahan}`}
        title="Lihat riwayat harga"
        className="text-ink-muted hover:text-primary-600"
      >
        <History />
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Riwayat Harga: ${namaBahan}`}
        description="Jejak seluruh perubahan harga standar bahan makanan ini."
        size="lg"
      >
        {riwayat.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-muted">Belum ada riwayat perubahan tercatat.</p>
        ) : (
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <TH>Waktu</TH>
                  <TH className="text-right">Harga Lama</TH>
                  <TH className="text-right">Harga Baru</TH>
                  <TH className="text-center">Perubahan</TH>
                  <TH>Sumber</TH>
                  <TH>Keterangan / Oleh</TH>
                </TR>
              </THead>
              <tbody>
                {riwayat.map((r) => {
                  const selisih = r.harga_lama ? r.harga_baru - r.harga_lama : 0;
                  const pct = r.harga_lama ? (selisih / r.harga_lama) * 100 : 0;

                  return (
                    <TR key={r.id_riwayat}>
                      <TD className="text-xs text-ink-muted">
                        {formatDateTime(new Date(r.berlaku_at))}
                      </TD>
                      <TD className="text-right tabular text-xs text-ink-muted">
                        {r.harga_lama ? formatRupiah(r.harga_lama) : "—"}
                      </TD>
                      <TD className="text-right tabular font-bold text-secondary-900">
                        {formatRupiah(r.harga_baru)}
                      </TD>
                      <TD className="text-center">
                        {r.harga_lama ? (
                          <Badge tone={selisih > 0 ? "accent" : selisih < 0 ? "success" : "neutral"}>
                            {selisih > 0 ? <TrendingUp /> : selisih < 0 ? <TrendingDown /> : null}
                            {formatPct(pct)}
                          </Badge>
                        ) : (
                          <Badge tone="neutral">Awal</Badge>
                        )}
                      </TD>
                      <TD>
                        <Badge tone="secondary">{r.sumber}</Badge>
                      </TD>
                      <TD className="text-xs">
                        <p className="font-medium text-secondary-900">{r.keterangan || "—"}</p>
                        <p className="text-[11px] text-ink-muted">Oleh: {r.dibuat_oleh}</p>
                      </TD>
                    </TR>
                  );
                })}
              </tbody>
            </Table>
          </TableWrap>
        )}
      </Modal>
    </>
  );
}


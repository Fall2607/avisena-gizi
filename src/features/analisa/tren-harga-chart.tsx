"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { BahanCombobox } from "@/features/belanja/bahan-combobox";
import { formatDate, formatRupiah } from "@/lib/format";

type PricePoint = {
  tanggal: string; // ISO string
  harga_satuan: number;
  harga_standar: number;
  no_nota: string | null;
  supplier: string;
};

type BahanWithHistory = {
  id: number;
  nama: string;
  satuan: string;
  kategori: string;
  currentStandar: number;
  history: PricePoint[];
};

export function TrenHargaChart({ bahanList }: { bahanList: BahanWithHistory[] }) {
  const [selectedId, setSelectedId] = useState<number>(bahanList[0]?.id ?? 0);

  const selectedBahan = useMemo(
    () => bahanList.find((b) => b.id === selectedId),
    [bahanList, selectedId]
  );

  const chartData = useMemo(() => {
    if (!selectedBahan) return [];
    return selectedBahan.history.map((h) => ({
      tanggalLabel: formatDate(new Date(h.tanggal)),
      rawDate: h.tanggal,
      "Harga Aktual": h.harga_satuan,
      "Harga Standar": h.harga_standar,
      supplier: h.supplier,
      no_nota: h.no_nota || "Tanpa No. Nota",
    }));
  }, [selectedBahan]);

  if (!selectedBahan) return null;

  return (
    <Card className="p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardHeader
          title="Tren Pergerakan Harga per Bahan"
          description={`Grafik histori fluktuasi harga belanja bahan makanan gizi dari waktu ke waktu.`}
          className="p-0"
        />

        <div className="w-full sm:w-80">
          <BahanCombobox
            value={selectedId}
            options={bahanList.map((b) => ({
              id: b.id,
              kode: null,
              nama: b.nama,
              satuan: b.satuan,
              kategori: b.kategori,
              hargaStandar: b.currentStandar,
            }))}
            onChange={(id) => setSelectedId(id)}
            placeholder="Cari bahan untuk tren harga..."
          />
        </div>
      </div>

      <div className="mt-6 h-80 w-full">
        {chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-ink-muted">
            Belum ada riwayat transaksi belanja untuk bahan ini.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e9ec" vertical={false} />
              <XAxis
                dataKey="tanggalLabel"
                tick={{ fill: "#7c7d80", fontSize: 11 }}
                axisLine={{ stroke: "#e7e9ec" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#7c7d80", fontSize: 11 }}
                axisLine={{ stroke: "#e7e9ec" }}
                tickLine={false}
                tickFormatter={(val) => `Rp ${Number(val).toLocaleString("id-ID")}`}
                domain={["auto", "auto"]}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const data = payload[0]?.payload;
                  return (
                    <div className="rounded-xl border border-line bg-white p-3 shadow-pop text-xs">
                      <p className="font-bold text-secondary-900">{label}</p>
                      <p className="text-ink-muted">{data?.supplier} ({data?.no_nota})</p>
                      <div className="mt-2 space-y-1">
                        <p className="font-semibold text-primary-600">
                          Harga Aktual: {formatRupiah(data?.["Harga Aktual"])} / {selectedBahan.satuan}
                        </p>
                        <p className="text-ink-muted">
                          Standar: {formatRupiah(data?.["Harga Standar"])} / {selectedBahan.satuan}
                        </p>
                      </div>
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
              <Line
                type="monotone"
                dataKey="Harga Aktual"
                stroke="#00A99D"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#00A99D" }}
                activeDot={{ r: 6 }}
              />
              <ReferenceLine
                y={selectedBahan.currentStandar}
                stroke="#F7941D"
                strokeDasharray="4 4"
                label={{
                  value: `Standar Master: ${formatRupiah(selectedBahan.currentStandar)}`,
                  fill: "#F7941D",
                  fontSize: 11,
                  position: "top",
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}


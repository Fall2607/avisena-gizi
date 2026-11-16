"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { formatCompact, formatPct, formatRupiah } from "@/lib/format";

// Avisena color palette for charts
const CATEGORY_COLORS = [
  "#00A99D", // Primary Teal
  "#1B5299", // Secondary Blue
  "#F7941D", // Accent Orange
  "#4FC9C0", // Light Teal
  "#3A6DB4", // Mid Blue
  "#F9AF50", // Light Orange
  "#00746C", // Deep Teal
  "#0F2D55", // Deep Navy
  "#B57B23", // Amber
];

// ─────────────────────────────────────────────
// 1. Tren Pengeluaran Belanja (Area Chart)
// ─────────────────────────────────────────────

type TrenPoint = {
  tanggalLabel: string;
  nominal: number;
};

export function TrenBelanjaChart({ data }: { data: TrenPoint[] }) {
  return (
    <Card className="p-5">
      <CardHeader
        title="Tren Pengeluaran Belanja"
        description="Pergerakan total nominal belanja bahan makanan per hari pada periode ini."
        className="p-0"
      />
      <div className="mt-6 h-72 w-full">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-ink-muted">
            Belum ada transaksi belanja pada periode ini.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
              <defs>
                <linearGradient id="colorTeal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00A99D" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#00A99D" stopOpacity={0.0} />
                </linearGradient>
              </defs>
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
                tickFormatter={(v) => `Rp ${formatCompact(v)}`}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="rounded-xl border border-line bg-white p-2.5 shadow-pop text-xs">
                      <p className="font-bold text-secondary-900">{label}</p>
                      <p className="mt-1 font-extrabold text-primary-600">
                        {formatRupiah(Number(payload[0]?.value ?? 0))}
                      </p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="nominal"
                stroke="#00A99D"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#colorTeal)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

// ─────────────────────────────────────────────
// 2. Komposisi Kategori Belanja (Pie / Donut Chart)
// ─────────────────────────────────────────────

type KategoriPoint = {
  nama: string;
  nominal: number;
  pct: number;
};

export function KomposisiKategoriChart({ data }: { data: KategoriPoint[] }) {
  return (
    <Card className="p-5">
      <CardHeader
        title="Komposisi per Kategori"
        description="Proporsi alokasi pengeluaran berdasarkan kelompok bahan makanan."
        className="p-0"
      />
      <div className="mt-4 flex flex-col items-center sm:flex-row sm:justify-between">
        <div className="h-64 w-full sm:w-1/2">
          {data.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-ink-muted">
              Tidak ada data.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="nominal"
                  nameKey="nama"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={2}
                >
                  {data.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [formatRupiah(Number(value)), "Total Belanja"]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e7e9ec",
                    fontSize: "12px",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Legend List */}
        <div className="w-full sm:w-1/2 space-y-2 mt-4 sm:mt-0 max-h-64 overflow-y-auto pr-1">
          {data.map((item, idx) => (
            <div key={item.nama} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="size-3 shrink-0 rounded-full"
                  style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                />
                <span className="truncate font-medium text-secondary-900">{item.nama}</span>
              </div>
              <div className="text-right pl-2">
                <span className="tabular font-bold text-secondary-900">{formatRupiah(item.nominal)}</span>
                <span className="ml-1 text-[11px] text-ink-muted">({formatPct(item.pct, false)})</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

// ─────────────────────────────────────────────
// 3. Top 10 Bahan Terbanyak Dibeli (Horizontal Bar Chart)
// ─────────────────────────────────────────────

type TopBahanPoint = {
  nama: string;
  satuan: string;
  totalNominal: number;
  totalQty: number;
};

export function TopBahanChart({ data }: { data: TopBahanPoint[] }) {
  const chartData = [...data].reverse();

  return (
    <Card className="p-5">
      <CardHeader
        title="Top 10 Pengeluaran Bahan Terbesar"
        description="Bahan makanan dengan total nominal belanja kumulatif tertinggi pada periode ini."
        className="p-0"
      />
      <div className="mt-6 h-80 w-full">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-ink-muted">
            Belum ada transaksi belanja.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={chartData}
              margin={{ top: 5, right: 30, left: 70, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e7e9ec" />
              <XAxis
                type="number"
                tick={{ fill: "#7c7d80", fontSize: 11 }}
                axisLine={{ stroke: "#e7e9ec" }}
                tickLine={false}
                tickFormatter={(v) => `Rp ${formatCompact(v)}`}
              />
              <YAxis
                type="category"
                dataKey="nama"
                tick={{ fill: "#1B5299", fontSize: 11, fontWeight: 600 }}
                axisLine={{ stroke: "#e7e9ec" }}
                tickLine={false}
                width={90}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0]?.payload as TopBahanPoint;
                  return (
                    <div className="rounded-xl border border-line bg-white p-3 shadow-pop text-xs">
                      <p className="font-bold text-secondary-900">{item.nama}</p>
                      <p className="mt-1 font-black text-primary-600">
                        {formatRupiah(item.totalNominal)}
                      </p>
                      <p className="text-ink-muted">
                        Total Kuantitas: {item.totalQty.toLocaleString("id-ID")} {item.satuan}
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="totalNominal" fill="#1B5299" radius={[0, 6, 6, 0]} barSize={16}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={i === chartData.length - 1 ? "#00A99D" : "#1B5299"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

// ─────────────────────────────────────────────
// 4. Belanja per Supplier (Bar Chart)
// ─────────────────────────────────────────────

type SupplierPoint = {
  nama: string;
  totalNominal: number;
  totalNota: number;
};

export function SupplierBelanjaChart({ data }: { data: SupplierPoint[] }) {
  return (
    <Card className="p-5">
      <CardHeader
        title="Distribusi Belanja per Supplier"
        description="Perbandingan alokasi pembelanjaan bahan makanan ke setiap rekanan supplier."
        className="p-0"
      />
      <div className="mt-6 h-72 w-full">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-ink-muted">
            Belum ada transaksi belanja.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e9ec" vertical={false} />
              <XAxis
                dataKey="nama"
                tick={{ fill: "#7c7d80", fontSize: 10 }}
                axisLine={{ stroke: "#e7e9ec" }}
                tickLine={false}
                interval={0}
                angle={-15}
                textAnchor="end"
              />
              <YAxis
                tick={{ fill: "#7c7d80", fontSize: 11 }}
                axisLine={{ stroke: "#e7e9ec" }}
                tickLine={false}
                tickFormatter={(v) => `Rp ${formatCompact(v)}`}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0]?.payload as SupplierPoint;
                  return (
                    <div className="rounded-xl border border-line bg-white p-3 shadow-pop text-xs">
                      <p className="font-bold text-secondary-900">{item.nama}</p>
                      <p className="mt-1 font-black text-secondary-900">{formatRupiah(item.totalNominal)}</p>
                      <p className="text-ink-muted">Total Nota: {item.totalNota}</p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="totalNominal" fill="#F7941D" radius={[6, 6, 0, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}


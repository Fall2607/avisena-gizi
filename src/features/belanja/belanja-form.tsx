"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Info,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, fieldClasses, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { todayIso } from "@/lib/dates";
import { formatPct, formatRupiah } from "@/lib/format";
import { cn, round2 } from "@/lib/utils";
import { initialActionState, type ActionState } from "@/lib/action-state";
import { saveBelanja } from "@/server/actions/belanja";
import { BahanCombobox } from "./bahan-combobox";

export type OptionBahan = {
  id: number;
  kode: string | null;
  nama: string;
  satuan: string;
  kategori: string;
  hargaStandar: number;
};

export type OptionSupplier = {
  id: number;
  nama: string;
  kontak: string | null;
};

type FormRow = {
  rowId: string;
  id_bahan: number | 0;
  qty: number;
  harga_satuan: number;
  update_standar: boolean;
};

type InitialData = {
  id?: number;
  tanggal: string;
  id_supplier: number;
  no_nota?: string | null;
  catatan?: string | null;
  foto_nota?: string | null;
  items: Array<{
    id_bahan: number;
    qty: number;
    harga_satuan: number;
    harga_standar: number;
  }>;
};

export function BelanjaForm({
  bahanList,
  supplierList,
  initialData,
}: {
  bahanList: OptionBahan[];
  supplierList: OptionSupplier[];
  initialData?: InitialData;
}) {
  const router = useRouter();
  const bahanMap = useMemo(() => new Map(bahanList.map((b) => [b.id, b])), [bahanList]);

  // State header
  const [tanggal, setTanggal] = useState(initialData?.tanggal ?? todayIso());
  const [idSupplier, setIdSupplier] = useState<number | "">(initialData?.id_supplier ?? "");
  const [noNota, setNoNota] = useState(initialData?.no_nota ?? "");
  const [catatan, setCatatan] = useState(initialData?.catatan ?? "");

  // State foto nota
  const [existingFoto, setExistingFoto] = useState<string | null>(initialData?.foto_nota ?? null);
  const [hapusFoto, setHapusFoto] = useState(false);
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State items
  const [rows, setRows] = useState<FormRow[]>(() => {
    if (initialData?.items && initialData.items.length > 0) {
      return initialData.items.map((it, idx) => ({
        rowId: `row_${idx}_${Date.now()}`,
        id_bahan: it.id_bahan,
        qty: it.qty,
        harga_satuan: it.harga_satuan,
        update_standar: false,
      }));
    }
    return [
      {
        rowId: `row_0_${Date.now()}`,
        id_bahan: 0,
        qty: 1,
        harga_satuan: 0,
        update_standar: false,
      },
    ];
  });

  // Handle preview foto lokal
  useEffect(() => {
    if (!fotoFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(fotoFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [fotoFile]);

  // Item helpers
  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        rowId: `row_${Date.now()}_${Math.random()}`,
        id_bahan: 0,
        qty: 1,
        harga_satuan: 0,
        update_standar: false,
      },
    ]);
  };

  const removeRow = (rowId: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.rowId !== rowId) : prev));
  };

  const updateRow = (rowId: string, patch: Partial<FormRow>) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.rowId !== rowId) return r;
        const updated = { ...r, ...patch };

        // Jika bahan diganti, otomatis set harga aktual default = harga standar master
        if ("id_bahan" in patch && patch.id_bahan) {
          const b = bahanMap.get(patch.id_bahan);
          if (b) {
            updated.harga_satuan = b.hargaStandar;
            updated.update_standar = b.hargaStandar === 0;
          }
        }
        return updated;
      })
    );
  };

  // Ringkasan kalkulasi live
  const summary = useMemo(() => {
    let totalBelanja = 0;
    let totalStandar = 0;
    let validCount = 0;

    for (const r of rows) {
      if (r.id_bahan > 0 && r.qty > 0) {
        validCount++;
        const sub = round2(r.qty * r.harga_satuan);
        totalBelanja += sub;

        const b = bahanMap.get(r.id_bahan);
        const std = b ? b.hargaStandar : r.harga_satuan;
        totalStandar += round2(r.qty * std);
      }
    }

    const selisih = totalBelanja - totalStandar;
    const pct = totalStandar > 0 ? (selisih / totalStandar) * 100 : 0;

    return {
      validCount,
      totalBelanja: round2(totalBelanja),
      totalStandar: round2(totalStandar),
      selisih: round2(selisih),
      pct,
    };
  }, [rows, bahanMap]);

  // Server action dispatch
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    saveBelanja,
    initialActionState
  );
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (!state.ts) return;
    if (state.ok) {
      toast.success(state.message);
      router.push("/belanja");
      router.refresh();
    } else {
      toast.error(state.message || "Gagal menyimpan nota belanja.");
    }
  }, [state, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!idSupplier) {
      toast.error("Silakan pilih supplier belanja.");
      return;
    }

    const validItems = rows
      .filter((r) => r.id_bahan > 0 && r.qty > 0)
      .map((r) => ({
        id_bahan: r.id_bahan,
        qty: Number(r.qty),
        harga_satuan: Number(r.harga_satuan),
        update_standar: Boolean(r.update_standar),
      }));

    if (validItems.length === 0) {
      toast.error("Tambahkan minimal 1 item bahan makanan yang valid.");
      return;
    }

    const fd = new FormData();
    if (initialData?.id) fd.append("id", String(initialData.id));
    fd.append("tanggal", tanggal);
    fd.append("id_supplier", String(idSupplier));
    if (noNota) fd.append("no_nota", noNota);
    if (catatan) fd.append("catatan", catatan);
    if (hapusFoto) fd.append("hapus_foto", "1");
    if (fotoFile) fd.append("foto_file", fotoFile);
    fd.append("items_json", JSON.stringify(validItems));

    startTransition(() => formAction(fd));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header Nota */}
      <Card className="p-5">
        <CardHeader
          title="Informasi Nota Belanja"
          description="Masukkan data faktur/struk pembelian harian dari supplier gizi."
        />
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Tanggal Belanja" htmlFor="tanggal" required>
            <Input
              id="tanggal"
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              required
            />
          </Field>

          <Field label="Supplier" htmlFor="id_supplier" required>
            <Select
              id="id_supplier"
              value={idSupplier}
              onChange={(e) => setIdSupplier(Number(e.target.value) || "")}
              required
            >
              <option value="" disabled>
                Pilih supplier...
              </option>
              {supplierList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama} {s.kontak ? `(${s.kontak})` : ""}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="No. Nota / Faktur" htmlFor="no_nota" hint="Opsional, sesuai struk">
            <Input
              id="no_nota"
              value={noNota}
              onChange={(e) => setNoNota(e.target.value)}
              placeholder="cth. NT/2026/089"
            />
          </Field>

          <Field label="Catatan Belanja" htmlFor="catatan" hint="Opsional">
            <Input
              id="catatan"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="cth. Belanja pagi shift 1"
            />
          </Field>
        </div>

        {/* Upload Foto Nota */}
        <div className="mt-5 border-t border-line/70 pt-4">
          <label className="text-[13px] font-semibold text-secondary-900">
            Foto Nota / Struk Fisik <span className="text-xs font-normal text-ink-muted">(Opsional, maks. 5 MB)</span>
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setFotoFile(f);
                  setHapusFoto(false);
                }
              }}
            />

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera /> {previewUrl || existingFoto ? "Ganti Foto" : "Unggah Foto Nota"}
            </Button>

            {previewUrl && (
              <div className="relative flex items-center gap-2 rounded-xl border border-line bg-surface p-1.5 pr-3">
                <div className="relative size-10 overflow-hidden rounded-lg bg-slate-200">
                  <Image src={previewUrl} alt="Preview" fill className="object-cover" />
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-secondary-900">{fotoFile?.name}</p>
                  <p className="text-ink-muted">Foto baru dipilih</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFotoFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="ml-2 rounded p-1 text-ink-muted hover:text-red-600"
                  aria-label="Batalkan foto"
                >
                  <X className="size-4" />
                </button>
              </div>
            )}

            {!previewUrl && existingFoto && !hapusFoto && (
              <div className="relative flex items-center gap-2 rounded-xl border border-line bg-surface p-1.5 pr-3">
                <div className="relative size-10 overflow-hidden rounded-lg bg-slate-200">
                  <Image src={`/api/nota/${existingFoto}`} alt="Nota tersimpan" fill className="object-cover" />
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-secondary-900">Foto Tersimpan</p>
                  <p className="text-ink-muted">Telah ada di sistem</p>
                </div>
                <button
                  type="button"
                  onClick={() => setHapusFoto(true)}
                  className="ml-2 rounded p-1 text-ink-muted hover:text-red-600"
                  title="Hapus foto ini"
                  aria-label="Hapus foto tersimpan"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            )}

            {hapusFoto && (
              <span className="text-xs text-red-600 font-medium">
                Foto akan dihapus saat disimpan.
                <button
                  type="button"
                  onClick={() => setHapusFoto(false)}
                  className="ml-1 underline hover:text-secondary-900"
                >
                  Batal
                </button>
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* Daftar Item Belanja */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-bold text-secondary-900">Daftar Bahan Makanan</h2>
            <p className="text-[13px] text-ink-muted">
              Pilih bahan, isi kuantitas dan harga satuan aktual pada nota.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addRow}>
            <Plus /> Tambah Baris Bahan
          </Button>
        </div>

        <div className="mt-4 space-y-3">
          {rows.map((row, idx) => {
            const currentBahan = bahanMap.get(row.id_bahan);
            const stdPrice = currentBahan ? currentBahan.hargaStandar : 0;
            const subtotal = round2(row.qty * row.harga_satuan);
            const diff = row.id_bahan > 0 ? row.harga_satuan - stdPrice : 0;
            const diffPct = stdPrice > 0 ? (diff / stdPrice) * 100 : 0;

            return (
              <div
                key={row.rowId}
                className="group relative rounded-2xl border border-line bg-surface/50 p-3.5 transition-colors hover:border-primary-300 sm:p-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-center">
                  {/* Pilihan Bahan */}
                  <div className="sm:col-span-5">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-secondary-800">
                        Item #{idx + 1} · Bahan Makanan
                      </label>
                      {currentBahan && (
                        <span className="text-[11px] font-bold text-secondary-900 bg-base-200 px-2 py-0.5 rounded-md border border-line">
                          Master: {currentBahan.hargaStandar > 0 ? `${formatRupiah(currentBahan.hargaStandar)}/${currentBahan.satuan}` : "Rp 0"}
                        </span>
                      )}
                    </div>
                    <BahanCombobox
                      value={row.id_bahan}
                      options={bahanList}
                      onChange={(id) => updateRow(row.rowId, { id_bahan: id })}
                    />
                  </div>

                  {/* Kuantitas */}
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-secondary-800">
                      Qty {currentBahan ? `(${currentBahan.satuan})` : ""}
                    </label>
                    <Input
                      type="number"
                      step="any"
                      min={0.01}
                      value={row.qty || ""}
                      onChange={(e) => updateRow(row.rowId, { qty: Number(e.target.value) || 0 })}
                      placeholder="cth. 5"
                      className="tabular"
                      required
                    />
                  </div>

                  {/* Harga Satuan Aktual di Nota */}
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-secondary-800">
                      Harga Nota (Rp)
                    </label>
                    <Input
                      type="number"
                      step="any"
                      min={0}
                      value={row.harga_satuan === 0 && currentBahan?.hargaStandar === 0 ? "" : row.harga_satuan || ""}
                      onChange={(e) => updateRow(row.rowId, { harga_satuan: Number(e.target.value) || 0 })}
                      placeholder={currentBahan && currentBahan.hargaStandar > 0 ? String(currentBahan.hargaStandar) : "Harga beli"}
                      className={cn(
                        "tabular font-semibold",
                        diff > 0 ? "border-accent text-accent-700 bg-accent-50/20" : diff < 0 ? "border-emerald-400 text-emerald-700 bg-emerald-50/20" : "text-secondary-900"
                      )}
                      required
                    />
                  </div>

                  {/* Subtotal & Hapus */}
                  <div className="flex items-center justify-between gap-2 sm:col-span-3 sm:justify-end">
                    <div className="text-right">
                      <p className="text-[11px] font-semibold text-ink-muted">Subtotal</p>
                      <p className="tabular text-sm font-extrabold text-secondary-900">
                        {formatRupiah(subtotal)}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeRow(row.rowId)}
                      disabled={rows.length <= 1}
                      className="text-ink-muted hover:bg-error/10 hover:text-error"
                      title="Hapus baris"
                      aria-label="Hapus baris"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>

                {/* Indikator hanya muncul jika harga BERUBAH atau master masih Rp 0 */}
                {currentBahan && (diff !== 0 || stdPrice === 0) && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {diff > 0 ? (
                        <Badge tone="accent">
                          <TrendingUp /> Harga Naik {formatPct(diffPct)} (+{formatRupiah(diff)} dari master)
                        </Badge>
                      ) : diff < 0 ? (
                        <Badge tone="success">
                          <TrendingDown /> Harga Turun {formatPct(diffPct)} ({formatRupiah(diff)} dari master)
                        </Badge>
                      ) : (
                        <Badge tone="accent">
                          <Info /> Master Rp 0 · Masukkan harga dari nota
                        </Badge>
                      )}
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-base-100 px-3 py-1.5 text-xs font-semibold text-secondary-900 shadow-xs ring-1 ring-line hover:bg-primary-50">
                      <input
                        type="checkbox"
                        checked={row.update_standar}
                        onChange={(e) => updateRow(row.rowId, { update_standar: e.target.checked })}
                        className="checkbox checkbox-primary checkbox-xs rounded"
                      />
                      <span>
                        {stdPrice === 0
                          ? `Simpan ${formatRupiah(row.harga_satuan)} sebagai harga master awal`
                          : `Perbarui harga master data menjadi ${formatRupiah(row.harga_satuan)}`}
                      </span>
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex justify-start">
          <Button type="button" variant="outline" size="sm" onClick={addRow}>
            <Plus /> Tambah Baris Bahan
          </Button>
        </div>
      </Card>

      {/* Ringkasan & Submit Bar */}
      <Card className="sticky bottom-4 z-20 border-primary-200 bg-white/95 p-4 shadow-pop backdrop-blur-md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-baseline gap-4 sm:gap-8">
            <div>
              <p className="text-xs text-ink-muted">Total Bahan</p>
              <p className="text-base font-bold text-secondary-900">{summary.validCount} item</p>
            </div>

            <div>
              <p className="text-xs text-ink-muted">Selisih vs Standar</p>
              <p
                className={`tabular text-base font-bold ${
                  summary.selisih > 0 ? "text-accent-600" : summary.selisih < 0 ? "text-emerald-600" : "text-secondary-900"
                }`}
              >
                {summary.selisih > 0 ? `+${formatRupiah(summary.selisih)}` : formatRupiah(summary.selisih)}
                {summary.selisih !== 0 && (
                  <span className="ml-1 text-xs font-normal">({formatPct(summary.pct)})</span>
                )}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-primary-700">Total Belanja Nota</p>
              <p className="tabular text-xl sm:text-2xl font-black text-secondary-900">
                {formatRupiah(summary.totalBelanja)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/belanja" className="inline-flex">
              <Button type="button" variant="outline">
                Batal
              </Button>
            </Link>
            <SubmitButton pending={pending} pendingText="Menyimpan Nota...">
              Simpan Nota Belanja
            </SubmitButton>
          </div>
        </div>
      </Card>
    </form>
  );
}

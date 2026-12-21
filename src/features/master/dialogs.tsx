"use client";

import { useActionState } from "react";
import { Power } from "lucide-react";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { FormDialog } from "@/components/ui/form-dialog";
import { Button } from "@/components/ui/button";
import { useActionFeedback } from "@/components/ui/use-action-feedback";
import { initialActionState, type ActionState } from "@/lib/action-state";
import {
  saveBahan,
  saveKategori,
  saveSatuan,
  saveSupplier,
  toggleBahan,
  toggleSupplier,
} from "@/server/actions/master";

type Mode = { mode: "create" } | { mode: "edit"; id: number };

// ─── Kategori ────────────────────────────────────────────────────────────────

export function KategoriDialog(props: Mode & { initial?: { nama_kategori: string; deskripsi: string | null } }) {
  const edit = props.mode === "edit";
  return (
    <FormDialog
      action={saveKategori}
      mode={props.mode}
      id={edit ? props.id : undefined}
      title={edit ? "Ubah Kategori" : "Tambah Kategori"}
      createLabel="Tambah Kategori"
    >
      {(errors) => (
        <>
          <Field label="Nama kategori" htmlFor="nama_kategori" required error={errors?.nama_kategori}>
            <Input
              id="nama_kategori"
              name="nama_kategori"
              defaultValue={props.initial?.nama_kategori}
              placeholder="cth. Sayuran"
              autoFocus
            />
          </Field>
          <Field label="Deskripsi" htmlFor="deskripsi" error={errors?.deskripsi}>
            <Textarea id="deskripsi" name="deskripsi" defaultValue={props.initial?.deskripsi ?? ""} />
          </Field>
        </>
      )}
    </FormDialog>
  );
}

// ─── Satuan ──────────────────────────────────────────────────────────────────

export function SatuanDialog(props: Mode & { initial?: { nama_satuan: string } }) {
  const edit = props.mode === "edit";
  return (
    <FormDialog
      action={saveSatuan}
      mode={props.mode}
      id={edit ? props.id : undefined}
      title={edit ? "Ubah Satuan" : "Tambah Satuan"}
      createLabel="Tambah Satuan"
      size="sm"
    >
      {(errors) => (
        <Field label="Nama satuan" htmlFor="nama_satuan" required error={errors?.nama_satuan}>
          <Input
            id="nama_satuan"
            name="nama_satuan"
            defaultValue={props.initial?.nama_satuan}
            placeholder="cth. kg, liter, ikat"
            autoFocus
          />
        </Field>
      )}
    </FormDialog>
  );
}

// ─── Supplier ────────────────────────────────────────────────────────────────

export function SupplierDialog(
  props: Mode & { initial?: { nama_supplier: string; kontak: string | null; alamat: string | null } },
) {
  const edit = props.mode === "edit";
  return (
    <FormDialog
      action={saveSupplier}
      mode={props.mode}
      id={edit ? props.id : undefined}
      title={edit ? "Ubah Supplier" : "Tambah Supplier"}
      createLabel="Tambah Supplier"
    >
      {(errors) => (
        <>
          <Field label="Nama supplier" htmlFor="nama_supplier" required error={errors?.nama_supplier}>
            <Input
              id="nama_supplier"
              name="nama_supplier"
              defaultValue={props.initial?.nama_supplier}
              placeholder="cth. UD Sayur Segar"
              autoFocus
            />
          </Field>
          <Field label="Kontak" htmlFor="kontak" hint="No. telepon / nama PIC" error={errors?.kontak}>
            <Input id="kontak" name="kontak" defaultValue={props.initial?.kontak ?? ""} />
          </Field>
          <Field label="Alamat" htmlFor="alamat" error={errors?.alamat}>
            <Textarea id="alamat" name="alamat" defaultValue={props.initial?.alamat ?? ""} />
          </Field>
        </>
      )}
    </FormDialog>
  );
}

// ─── Bahan Makanan ───────────────────────────────────────────────────────────

type Option = { id: number; nama: string };

export type BahanInitial = {
  kode_bahan: string | null;
  nama_bahan: string;
  id_kategori: number;
  id_satuan: number;
  harga_awal: number;
  porsi: number | null;
};

export function BahanDialog(props: Mode & { initial?: BahanInitial; kategori: Option[]; satuan: Option[] }) {
  const edit = props.mode === "edit";
  return (
    <FormDialog
      action={saveBahan}
      mode={props.mode}
      id={edit ? props.id : undefined}
      title={edit ? "Ubah Bahan Makanan" : "Tambah Bahan Makanan"}
      description={edit ? "Perubahan harga standar akan tercatat di riwayat harga." : undefined}
      createLabel="Tambah Bahan"
      size="lg"
    >
      {(errors) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Kode bahan" htmlFor="kode_bahan" error={errors?.kode_bahan} hint="Opsional, harus unik">
            <Input id="kode_bahan" name="kode_bahan" defaultValue={props.initial?.kode_bahan ?? ""} placeholder="SY-001" />
          </Field>
          <Field label="Nama bahan" htmlFor="nama_bahan" required error={errors?.nama_bahan}>
            <Input id="nama_bahan" name="nama_bahan" defaultValue={props.initial?.nama_bahan} autoFocus />
          </Field>
          <Field label="Kategori" htmlFor="id_kategori" required error={errors?.id_kategori}>
            <Select id="id_kategori" name="id_kategori" defaultValue={props.initial?.id_kategori ?? ""}>
              <option value="" disabled>
                Pilih kategori
              </option>
              {props.kategori.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Satuan" htmlFor="id_satuan" required error={errors?.id_satuan}>
            <Select id="id_satuan" name="id_satuan" defaultValue={props.initial?.id_satuan ?? ""}>
              <option value="" disabled>
                Pilih satuan
              </option>
              {props.satuan.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Harga standar (Rp)" htmlFor="harga_awal" required error={errors?.harga_awal}>
            <Input
              id="harga_awal"
              name="harga_awal"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              defaultValue={props.initial?.harga_awal}
              className="tabular"
            />
          </Field>
          <Field
            label="Porsi per satuan"
            htmlFor="porsi"
            hint="Opsional · jumlah porsi dalam 1 satuan"
            error={errors?.porsi}
          >
            <Input
              id="porsi"
              name="porsi"
              type="number"
              inputMode="decimal"
              min={0.01}
              step="any"
              placeholder="cth. 10"
              defaultValue={props.initial?.porsi ?? ""}
              className="tabular"
            />
          </Field>
          {edit && (
            <Field
              label="Alasan perubahan harga"
              htmlFor="keterangan_harga"
              hint="Diisi bila harga standar diubah"
              error={errors?.keterangan_harga}
              className="sm:col-span-2"
            >
              <Input id="keterangan_harga" name="keterangan_harga" placeholder="cth. Penyesuaian harga pasar" />
            </Field>
          )}
        </div>
      )}
    </FormDialog>
  );
}

// ─── Toggle status aktif ─────────────────────────────────────────────────────

const toggleActions = { bahan: toggleBahan, supplier: toggleSupplier } as const;

export function StatusToggle({ entity, id, active }: { entity: keyof typeof toggleActions; id: number; active: boolean }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(toggleActions[entity], initialActionState);
  useActionFeedback(state);

  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <Button
        type="submit"
        variant="ghost"
        size="icon-sm"
        disabled={pending}
        aria-label={active ? "Nonaktifkan" : "Aktifkan"}
        title={active ? "Nonaktifkan" : "Aktifkan"}
        className={active ? "text-ink-muted hover:text-accent-700" : "text-primary-600 hover:text-primary-700"}
      >
        <Power />
      </Button>
    </form>
  );
}


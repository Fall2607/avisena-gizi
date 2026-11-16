"use client";

import { useState } from "react";
import { Edit3, Sliders } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input } from "@/components/ui/input";
import { NAMA_BULAN } from "@/lib/format";
import { bulkSetAnggaran, saveAnggaran } from "@/server/actions/anggaran";

export function EditAnggaranDialog({
  tahun,
  bulan,
  currentNominal,
  currentCatatan,
}: {
  tahun: number;
  bulan: number;
  currentNominal: number;
  currentCatatan: string | null;
}) {
  const namaBulan = NAMA_BULAN[bulan - 1];

  return (
    <FormDialog
      action={saveAnggaran}
      mode="edit"
      title={`Atur Anggaran: ${namaBulan} ${tahun}`}
      description="Tentukan alokasi pagu anggaran belanja bahan makanan gizi untuk bulan ini."
      size="sm"
    >
      {(errors) => (
        <>
          <input type="hidden" name="tahun" value={tahun} />
          <input type="hidden" name="bulan" value={bulan} />
          <Field label="Nominal Anggaran (Rp)" htmlFor="nominal" required error={errors?.nominal}>
            <Input
              id="nominal"
              name="nominal"
              type="number"
              min={0}
              step="any"
              defaultValue={currentNominal}
              autoFocus
              className="tabular"
            />
          </Field>
          <Field label="Catatan Alokasi" htmlFor="catatan" error={errors?.catatan}>
            <Input id="catatan" name="catatan" defaultValue={currentCatatan ?? ""} placeholder="cth. Pagu standar gizi" />
          </Field>
        </>
      )}
    </FormDialog>
  );
}

export function BulkAnggaranDialog({ tahun }: { tahun: number }) {
  return (
    <FormDialog
      action={bulkSetAnggaran}
      mode="create"
      createLabel="Set Anggaran Setahun"
      title={`Set Anggaran Bulanan Tahun ${tahun}`}
      description="Menetapkan nominal anggaran yang sama secara seragam untuk seluruh 12 bulan di tahun ini."
      size="sm"
    >
      {(errors) => (
        <>
          <input type="hidden" name="tahun" value={tahun} />
          <Field label="Nominal per Bulan (Rp)" htmlFor="bulk_nominal" required error={errors?.nominal}>
            <Input
              id="bulk_nominal"
              name="nominal"
              type="number"
              min={0}
              step="any"
              placeholder="cth. 70000000"
              autoFocus
              className="tabular"
            />
          </Field>
          <Field label="Catatan" htmlFor="bulk_catatan" error={errors?.catatan}>
            <Input id="bulk_catatan" name="catatan" placeholder="cth. Pagu anggaran APBD/RBA" />
          </Field>
        </>
      )}
    </FormDialog>
  );
}


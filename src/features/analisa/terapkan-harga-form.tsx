"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionFeedback } from "@/components/ui/use-action-feedback";
import { initialActionState, type ActionState } from "@/lib/action-state";
import { applyHargaTerakhir } from "@/server/actions/analisa";

export function TerapkanHargaButton({
  idBahan,
  hargaBaru,
  idBelanja,
}: {
  idBahan: number;
  hargaBaru: number;
  idBelanja?: number;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    applyHargaTerakhir,
    initialActionState
  );
  useActionFeedback(state);

  return (
    <form action={formAction} className="inline-block">
      <input type="hidden" name="id_bahan" value={idBahan} />
      <input type="hidden" name="harga_baru" value={hargaBaru} />
      {idBelanja && <input type="hidden" name="id_belanja" value={idBelanja} />}
      <SubmitButton
        variant="outline"
        size="sm"
        pending={pending}
        pendingText="Menerapkan..."
        className="text-xs text-primary-700 hover:border-primary-400 hover:bg-primary-50"
      >
        <Check className="size-3.5" /> Terapkan sbg Standar
      </SubmitButton>
    </form>
  );
}


"use client";

import { useActionState, useState, useTransition } from "react";
import { Pencil, Plus } from "lucide-react";
import { initialActionState, type ActionState } from "@/lib/action-state";
import { Button } from "./button";
import { Modal } from "./modal";
import { SubmitButton } from "./submit-button";
import { useActionFeedback } from "./use-action-feedback";

export type FieldErrors = ActionState["fieldErrors"];

type FormDialogProps = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  mode: "create" | "edit";
  title: string;
  description?: string;
  createLabel?: string;
  size?: "sm" | "md" | "lg";
  id?: number;
  children: (errors: FieldErrors) => React.ReactNode;
};

/**
 * Dialog form generik untuk CRUD master data (create & edit).
 * Submit dilakukan manual (bukan `action` prop) agar isian tidak ter-reset
 * otomatis oleh React ketika validasi gagal.
 */
export function FormDialog({
  action,
  mode,
  title,
  description,
  createLabel = "Tambah",
  size = "md",
  id,
  children,
}: FormDialogProps) {
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(0);
  const [state, formAction, pending] = useActionState(action, initialActionState);
  const [, startTransition] = useTransition();
  useActionFeedback(state, () => setOpen(false));

  const openDialog = () => {
    setOpenedAt(Date.now());
    setOpen(true);
  };

  const errors = state.ts && state.ts > openedAt && !state.ok ? state.fieldErrors : undefined;

  return (
    <>
      {mode === "create" ? (
        <Button onClick={openDialog}>
          <Plus /> {createLabel}
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={openDialog}
          aria-label={title}
          className="text-ink-muted hover:text-secondary-700"
        >
          <Pencil />
        </Button>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={title} description={description} size={size}>
        <form
          key={openedAt}
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            startTransition(() => formAction(fd));
          }}
        >
          {id !== undefined && <input type="hidden" name="id" value={id} />}
          {children(errors)}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <SubmitButton pending={pending} pendingText="Menyimpan...">
              Simpan
            </SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

"use client";

import { useActionState, useState } from "react";
import { Trash2 } from "lucide-react";
import { initialActionState, type ActionState } from "@/lib/action-state";
import { Button } from "./button";
import { Modal } from "./modal";
import { SubmitButton } from "./submit-button";
import { useActionFeedback } from "./use-action-feedback";

type ConfirmDeleteProps = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  id: number;
  title: string;
  description: string;
  confirmLabel?: string;
  trigger?: "icon" | "button";
};

export function ConfirmDelete({
  action,
  id,
  title,
  description,
  confirmLabel = "Hapus",
  trigger = "icon",
}: ConfirmDeleteProps) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(action, initialActionState);
  useActionFeedback(state, () => setOpen(false));

  return (
    <>
      {trigger === "icon" ? (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setOpen(true)}
          aria-label={title}
          className="text-ink-muted hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 />
        </Button>
      ) : (
        <Button variant="outline" onClick={() => setOpen(true)} className="text-red-600 hover:border-red-200 hover:bg-red-50">
          <Trash2 /> {confirmLabel}
        </Button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={title} size="sm">
        <form action={formAction} className="space-y-5">
          <input type="hidden" name="id" value={id} />
          <p className="text-sm leading-relaxed">{description}</p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <SubmitButton variant="danger" pendingText="Memproses...">
              {confirmLabel}
            </SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}


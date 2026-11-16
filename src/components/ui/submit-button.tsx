"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "./button";

type SubmitButtonProps = ButtonProps & {
  pendingText?: string;
  /** Override status pending (untuk form yang di-submit manual). */
  pending?: boolean;
};

export function SubmitButton({ children, pendingText, disabled, pending: pendingProp, ...props }: SubmitButtonProps) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <Button type="submit" disabled={pending || disabled} aria-busy={pending} {...props}>
      {pending && <Loader2 className="animate-spin" />}
      {pending && pendingText ? pendingText : children}
    </Button>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import type { ActionState } from "@/lib/action-state";

/** Tampilkan toast setiap kali state action berubah, dan panggil onSuccess bila sukses. */
export function useActionFeedback(state: ActionState, onSuccess?: () => void) {
  const lastTs = useRef<number | undefined>(undefined);
  const callback = useRef(onSuccess);
  callback.current = onSuccess;

  useEffect(() => {
    if (!state.ts || state.ts === lastTs.current) return;
    lastTs.current = state.ts;
    if (state.ok) {
      toast.success(state.message);
      callback.current?.();
    } else if (state.message) {
      toast.error(state.message);
    }
  }, [state]);
}


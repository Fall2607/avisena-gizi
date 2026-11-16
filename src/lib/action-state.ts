/** Bentuk standar hasil Server Action untuk form. */
export type ActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** penanda unik agar efek (toast/close dialog) terpicu walau pesan sama */
  ts?: number;
};

export const initialActionState: ActionState = { ok: false, message: "" };

export function success(message: string): ActionState {
  return { ok: true, message, ts: Date.now() };
}

export function failure(message: string, fieldErrors?: ActionState["fieldErrors"]): ActionState {
  return { ok: false, message, fieldErrors, ts: Date.now() };
}


import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const fieldClasses =
  "input input-bordered w-full bg-base-100 text-sm text-secondary-900 placeholder:text-ink-muted/70 " +
  "focus:input-primary transition-all duration-150 " +
  "disabled:cursor-not-allowed disabled:bg-base-200 disabled:text-ink-muted " +
  "aria-[invalid=true]:input-error";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn(fieldClasses, "h-10", className)} {...props} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      className={cn(
        "select select-bordered w-full h-10 bg-base-100 text-sm text-secondary-900 focus:select-primary transition-all duration-150 disabled:cursor-not-allowed disabled:bg-base-200",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        className={cn(
          "textarea textarea-bordered w-full bg-base-100 text-sm text-secondary-900 focus:textarea-primary min-h-20 py-2.5 transition-all duration-150",
          className,
        )}
        {...props}
      />
    );
  },
);

type FieldProps = {
  label: string;
  htmlFor: string;
  error?: string[] | string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
};

export function Field({ label, htmlFor, error, hint, required, className, children }: FieldProps) {
  const message = Array.isArray(error) ? error[0] : error;
  return (
    <div className={cn("fieldset flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="fieldset-label text-[13px] font-semibold text-secondary-900">
        {label}
        {required && <span className="ml-0.5 text-accent-600">*</span>}
      </label>
      {children}
      {message ? (
        <p className="text-xs font-medium text-error" role="alert">
          {message}
        </p>
      ) : hint ? (
        <p className="fieldset-label text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

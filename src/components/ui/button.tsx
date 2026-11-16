import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "accent";
type Size = "sm" | "md" | "lg" | "icon" | "icon-sm";

const base = "btn font-semibold transition-all duration-200 select-none [&_svg]:shrink-0";

const variants: Record<Variant, string> = {
  primary: "btn-primary text-white shadow-xs",
  secondary: "btn-secondary text-white shadow-xs",
  accent: "btn-accent text-white shadow-xs",
  outline: "btn-outline border-line bg-base-100 text-secondary-800 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-800",
  ghost: "btn-ghost text-ink hover:bg-secondary-50 hover:text-secondary-800",
  danger: "btn-error text-white shadow-xs",
};

const sizes: Record<Size, string> = {
  sm: "btn-sm text-xs [&_svg]:size-3.5",
  md: "btn-md text-sm [&_svg]:size-4",
  lg: "btn-lg text-base [&_svg]:size-5",
  icon: "btn-square btn-md [&_svg]:size-4",
  "icon-sm": "btn-square btn-sm rounded-lg [&_svg]:size-4",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string): string {
  return cn(base, variants[variant], sizes[size], className);
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", className, type = "button", ...props },
  ref,
) {
  return <button ref={ref} type={type} className={buttonClasses(variant, size, className)} {...props} />;
});

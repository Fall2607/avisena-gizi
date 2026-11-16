import { cn } from "@/lib/utils";

type Tone = "primary" | "secondary" | "accent" | "neutral" | "danger" | "success";

const tones: Record<Tone, string> = {
  primary: "badge-primary badge-soft text-primary-800 font-bold",
  secondary: "badge-secondary badge-soft text-secondary-800 font-bold",
  accent: "badge-accent badge-soft text-accent-800 font-bold",
  neutral: "badge-neutral badge-soft text-ink font-semibold",
  danger: "badge-error badge-soft text-error font-bold",
  success: "badge-success badge-soft text-success font-bold",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "badge badge-sm inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 text-[11px] [&_svg]:size-3",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

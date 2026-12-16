import type { HTMLAttributes } from "react";

type BadgeVariant = "default" | "primary" | "accent" | "success" | "warning";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-surface-muted text-muted-foreground border-border",
  primary: "bg-primary/15 text-primary border-primary/25",
  accent: "bg-accent text-accent-foreground border-transparent",
  success: "bg-success/15 text-success border-success/25",
  warning: "bg-warning/15 text-warning border-warning/25",
};

/** Etiket ve durum göstergesi bileşeni. */
export function Badge({
  variant = "default",
  className = "",
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
}

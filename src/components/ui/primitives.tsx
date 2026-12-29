import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-xl border border-border bg-surface text-foreground", className)}
      {...props}
    />
  );
}

type TagTone = "neutral" | "warmth" | "rain" | "sage" | "danger";

const tagStyles: Record<TagTone, string> = {
  neutral: "bg-surface-subtle text-secondary-foreground border-border",
  warmth: "bg-warmth-soft text-warmth border-warmth-border",
  rain: "bg-rain-soft text-rain border-rain-border",
  sage: "bg-sage-soft text-sage border-sage-border",
  danger: "bg-danger-soft text-danger border-danger-border",
};

export function RuleTag({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: TagTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium",
        tagStyles[tone],
        className
      )}
      {...props}
    />
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = "text", ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "h-10 w-full rounded-lg border border-border bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-1.5 block text-xs font-medium text-secondary-foreground", className)}
      {...props}
    />
  );
}

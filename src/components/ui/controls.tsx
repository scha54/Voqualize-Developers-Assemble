import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = "text", ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "flex h-10 w-full rounded-xl border border-[#ddd2c1] bg-white px-3.5 py-2 text-sm text-[#172b2a] placeholder:text-[#869795] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c86432]/40 focus-visible:border-[#c86432] disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[76px] w-full rounded-xl border border-[#ddd2c1] bg-white px-3.5 py-2.5 text-sm text-[#172b2a] placeholder:text-[#869795] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c86432]/40 focus-visible:border-[#c86432] disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const ProgressBar = ({ value, className }: { value: number; className?: string }) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-[#ebe3d6]", className)}
    >
      <div
        className="h-full rounded-full bg-[#2d6a4f] transition-all duration-500 ease-out"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

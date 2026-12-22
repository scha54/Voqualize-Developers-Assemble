import * as React from "react";
import { cn } from "@/lib/utils";

const TONES = {
  neutral: "bg-[#f2ece2] text-[#3f5250] border-[#e4dbcd]",
  accent: "bg-[#faece3] text-[#a54b20] border-[#f0cdb9]",
  success: "bg-[#e7f3ec] text-[#22543d] border-[#c4e0cf]",
  warning: "bg-[#fef4e2] text-[#92400e] border-[#f6d99e]",
  error: "bg-[#fdedeb] text-[#912018] border-[#f5c2bc]",
  ink: "bg-[#172b2a] text-[#faf7f2] border-[#172b2a]",
} as const;

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: keyof typeof TONES;
}

export function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

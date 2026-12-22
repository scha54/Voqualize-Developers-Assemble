"use client";

import { AlertCircle, AlertTriangle, CheckCircle2, Info, Sparkles } from "lucide-react";
import type { FormWarning, ResidenceFieldKey } from "@/lib/domain/residence-schema";
import { getDictionary, type LocaleCode } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface WarningsPanelProps {
  locale: LocaleCode;
  warnings: FormWarning[];
  onJumpToWarning: (warning: FormWarning) => void;
  onAskGuide?: (field?: ResidenceFieldKey) => void;
}

export function WarningsPanel({
  locale,
  warnings,
  onJumpToWarning,
  onAskGuide,
}: WarningsPanelProps) {
  const dict = getDictionary(locale);

  if (warnings.length === 0) {
    return (
      <div className="flex items-center gap-2.5 rounded-2xl border border-[#c4e0cf] bg-[#e7f3ec] px-4 py-3 text-sm font-medium text-[#22543d]">
        <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
        <span>{dict.warnings.allClear}</span>
      </div>
    );
  }

  const missingCount = warnings.filter((w) => w.kind === "missing").length;
  const mismatchCount = warnings.filter((w) => w.kind !== "missing").length;

  return (
    <div className="rounded-2xl border border-[#f2d39c] bg-[#fffaf0] p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#78350f]">
          <AlertTriangle className="h-4 w-4 text-[#b45309]" />
          <span>{dict.warnings.title}</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium">
          {missingCount > 0 && (
            <span className="rounded-full bg-[#fdedeb] px-2.5 py-0.5 text-[#912018]">
              {missingCount} {dict.warnings.missingCount}
            </span>
          )}
          {mismatchCount > 0 && (
            <span className="rounded-full bg-[#fef4e2] px-2.5 py-0.5 text-[#92400e]">
              {mismatchCount} {dict.warnings.mismatchCount}
            </span>
          )}
        </div>
      </div>

      <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
        {warnings.map((w) => {
          const Icon =
            w.severity === "error"
              ? AlertCircle
              : w.severity === "info"
                ? Info
                : AlertTriangle;
          return (
            <li
              key={w.id}
              className={cn(
                "flex flex-col justify-between gap-2 rounded-xl border bg-white px-3 py-2.5 sm:flex-row sm:items-center",
                w.severity === "error"
                  ? "border-[#f5c2bc]"
                  : w.severity === "info"
                    ? "border-[#d8e3e2]"
                    : "border-[#f6d99e]",
              )}
            >
              <div className="flex items-start gap-2.5">
                <Icon
                  className={cn(
                    "mt-0.5 h-4 w-4 shrink-0",
                    w.severity === "error"
                      ? "text-[#b42318]"
                      : w.severity === "info"
                        ? "text-[#4e6361]"
                        : "text-[#b45309]",
                  )}
                />
                <div>
                  <p className="text-xs font-semibold text-[#172b2a]">{w.title[locale]}</p>
                  <p className="text-xs text-[#546967]">{w.detail[locale]}</p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 pl-6 sm:pl-0">
                <button
                  type="button"
                  onClick={() => onJumpToWarning(w)}
                  className="rounded-lg bg-[#f2ece2] px-2.5 py-1 text-[11px] font-medium text-[#172b2a] hover:bg-[#e4dbcd] cursor-pointer"
                >
                  {dict.warnings.jumpToField}
                </button>
                {onAskGuide && w.field && (
                  <button
                    type="button"
                    onClick={() => onAskGuide(w.field)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#faece3] px-2.5 py-1 text-[11px] font-medium text-[#a54b20] hover:bg-[#f5dccb] cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" />
                    {dict.warnings.askGuide}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

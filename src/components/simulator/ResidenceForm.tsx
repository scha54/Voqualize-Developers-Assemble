"use client";

import { useEffect, useRef } from "react";
import { HelpCircle, Sparkles } from "lucide-react";
import type {
  FieldSourceMap,
  FormWarning,
  ResidenceFieldKey,
  ResidenceFormData,
} from "@/lib/domain/residence-schema";
import { getDictionary, type LocaleCode } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/controls";
import { cn } from "@/lib/utils";

interface ResidenceFormProps {
  locale: LocaleCode;
  step: number;
  formData: Partial<ResidenceFormData>;
  fieldSources: FieldSourceMap;
  spotlightField: ResidenceFieldKey | null;
  warnings: FormWarning[];
  onChange: (field: ResidenceFieldKey, value: string) => void;
  onExplainField?: (field: ResidenceFieldKey) => void;
}

export function ResidenceForm({
  locale,
  step,
  formData,
  fieldSources,
  spotlightField,
  warnings,
  onChange,
  onExplainField,
}: ResidenceFormProps) {
  const dict = getDictionary(locale);
  const refs = useRef<Partial<Record<ResidenceFieldKey, HTMLDivElement | null>>>({});

  useEffect(() => {
    if (!spotlightField) return;
    const el = refs.current[spotlightField];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [spotlightField, step]);

  function renderField(field: ResidenceFieldKey, type: "text" | "date" | "email" | "tel" | "number" | "select" = "text", options?: { value: string; label: string }[], required = true) {
    const t = dict.form.fields[field];
    const source = fieldSources[field];
    const isSpotlit = spotlightField === field;
    const fieldWarnings = warnings.filter((w) => w.field === field);
    const hasError = fieldWarnings.some((w) => w.severity === "error");
    const hasWarn = fieldWarnings.some((w) => w.severity === "warning");

    return (
      <div
        key={field}
        ref={(el) => {
          refs.current[field] = el;
        }}
        data-stage-thing={field}
        className={cn(
          "relative rounded-2xl border p-3.5 transition-all duration-300",
          isSpotlit
            ? "unwritten-spotlight-active"
            : hasError
              ? "border-[#f5c2bc] bg-[#fffbfb]"
              : hasWarn
                ? "border-[#f6d99e] bg-[#fffdf7]"
                : "border-[#ece4d7] bg-white",
        )}
      >
        {isSpotlit && (
          <div className="mb-2 inline-flex items-center gap-1 rounded-full bg-[#c86432] px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
            <Sparkles className="h-2.5 w-2.5" />
            {dict.guide.spotlightLabel}
          </div>
        )}

        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
          <label
            htmlFor={`field-${field}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#172b2a]"
          >
            <span>{t.label}</span>
            {required && <span className="text-[#c86432]">*</span>}
            {t.jargonTerm && (
              <span className="rounded bg-[#f2ece2] px-1.5 py-0.5 text-[10px] font-medium text-[#546967]">
                {t.jargonTerm}
              </span>
            )}
          </label>

          <div className="flex items-center gap-1">
            {source === "agent" && (
              <Badge tone="success" className="px-2 py-0 text-[10px]">
                {dict.form.filledByAgent}
              </Badge>
            )}
            {source === "ocr" && (
              <Badge tone="accent" className="px-2 py-0 text-[10px]">
                {dict.form.filledByOcr}
              </Badge>
            )}
            {onExplainField && (
              <button
                type="button"
                onClick={() => onExplainField(field)}
                className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium text-[#627674] hover:bg-[#f2ece2] hover:text-[#172b2a] cursor-pointer"
                title={t.plainExplanation}
              >
                <HelpCircle className="h-3 w-3" />
                {dict.form.plainLanguageTag}
              </button>
            )}
          </div>
        </div>

        {type === "select" && options ? (
          <select
            id={`field-${field}`}
            value={formData[field] ?? ""}
            onChange={(e) => onChange(field, e.target.value)}
            className="h-10 w-full rounded-xl border border-[#ddd2c1] bg-white px-3 text-sm text-[#172b2a] focus:border-[#c86432] focus:outline-none focus:ring-2 focus:ring-[#c86432]/25"
          >
            <option value="">{t.placeholder}</option>
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <Input
            id={`field-${field}`}
            type={type}
            value={formData[field] ?? ""}
            placeholder={t.placeholder}
            maxLength={field === "aadhaarLast4" ? 4 : field === "pinCode" ? 6 : field === "mobile" ? 10 : undefined}
            onChange={(e) => onChange(field, e.target.value)}
          />
        )}

        <p className="mt-1.5 text-[11px] leading-snug text-[#5f7472]">
          {t.plainExplanation}
        </p>

        {fieldWarnings.length > 0 && (
          <p className={cn("mt-1.5 text-[11px] font-medium", hasError ? "text-[#b42318]" : "text-[#92400e]")}>
            {fieldWarnings[0].title[locale]}
          </p>
        )}
      </div>
    );
  }

  if (step === 0) {
    return (
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div className="sm:col-span-2">{renderField("fullName")}</div>
        <div className="sm:col-span-2">{renderField("guardianName")}</div>
        {renderField("dateOfBirth", "date")}
        {renderField("gender", "select", dict.form.options.gender)}
        {renderField("mobile", "tel")}
        {renderField("aadhaarLast4", "text")}
        <div className="sm:col-span-2">{renderField("email", "email", undefined, false)}</div>
      </div>
    );
  }

  return (
    <div className="grid gap-3.5 sm:grid-cols-2">
      <div className="sm:col-span-2">{renderField("streetAddress")}</div>
      {renderField("district")}
      {renderField("tehsil")}
      {renderField("state")}
      {renderField("pinCode", "text")}
      {renderField("yearsAtAddress", "number")}
      {renderField("addressType", "select", dict.form.options.addressType)}
      <div className="sm:col-span-2">
        {renderField("purpose", "select", dict.form.options.purpose)}
      </div>
    </div>
  );
}

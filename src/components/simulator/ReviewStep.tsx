"use client";

import { useState } from "react";
import { CheckCircle2, Edit3, FileText, ShieldCheck } from "lucide-react";
import type {
  FormWarning,
  ResidenceFieldKey,
  ResidenceFormData,
  UploadedDocumentRecord,
} from "@/lib/domain/residence-schema";
import { getDictionary, type LocaleCode } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ReviewStepProps {
  locale: LocaleCode;
  formData: Partial<ResidenceFormData>;
  documents: UploadedDocumentRecord[];
  warnings: FormWarning[];
  onEditStep: (step: number) => void;
  onConfirm: () => void;
}

export function ReviewStep({
  locale,
  formData,
  documents,
  warnings,
  onEditStep,
  onConfirm,
}: ReviewStepProps) {
  const dict = getDictionary(locale);
  const [declareAccurate, setDeclareAccurate] = useState(false);
  const [ackSimulation, setAckSimulation] = useState(false);

  const blockingErrors = warnings.filter((w) => w.severity === "error");
  const canConfirm = blockingErrors.length === 0 && declareAccurate && ackSimulation;

  const identityKeys: ResidenceFieldKey[] = [
    "fullName",
    "guardianName",
    "dateOfBirth",
    "gender",
    "mobile",
    "aadhaarLast4",
    "email",
  ];
  const addressKeys: ResidenceFieldKey[] = [
    "streetAddress",
    "district",
    "tehsil",
    "state",
    "pinCode",
    "yearsAtAddress",
    "addressType",
    "purpose",
  ];

  function displayValue(key: ResidenceFieldKey): string {
    const val = formData[key];
    if (!val) return "—";
    if (key === "aadhaarLast4") return `XXXX XXXX ${val}`;
    if (key === "gender") {
      return dict.form.options.gender.find((o) => o.value === val)?.label ?? val;
    }
    if (key === "addressType") {
      return dict.form.options.addressType.find((o) => o.value === val)?.label ?? val;
    }
    if (key === "purpose") {
      return dict.form.options.purpose.find((o) => o.value === val)?.label ?? val;
    }
    return String(val);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-[#172b2a]">{dict.review.title}</h3>
          <p className="mt-1 text-sm text-[#546967]">{dict.review.subtitle}</p>
        </div>
        <Badge tone={blockingErrors.length === 0 ? "success" : "error"}>
          {blockingErrors.length === 0 ? dict.review.readyBadge : dict.review.notReadyBadge}
        </Badge>
      </div>

      {/* Section 1: Identity */}
      <div className="rounded-2xl border border-[#e4dbcd] bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[#172b2a]">
            {dict.form.steps[0].title}
          </h4>
          <Button type="button" variant="ghost" size="sm" onClick={() => onEditStep(0)}>
            <Edit3 className="h-3.5 w-3.5" />
            {dict.form.edit}
          </Button>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2">
          {identityKeys.map((k) => (
            <div key={k}>
              <dt className="text-[11px] text-[#6b7f7d]">{dict.form.fields[k].label}</dt>
              <dd className="text-sm font-medium text-[#172b2a]">{displayValue(k)}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Section 2: Address */}
      <div className="rounded-2xl border border-[#e4dbcd] bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[#172b2a]">
            {dict.form.steps[1].title}
          </h4>
          <Button type="button" variant="ghost" size="sm" onClick={() => onEditStep(1)}>
            <Edit3 className="h-3.5 w-3.5" />
            {dict.form.edit}
          </Button>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2">
          {addressKeys.map((k) => (
            <div key={k} className={k === "streetAddress" ? "sm:col-span-2" : undefined}>
              <dt className="text-[11px] text-[#6b7f7d]">{dict.form.fields[k].label}</dt>
              <dd className="text-sm font-medium text-[#172b2a]">{displayValue(k)}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Section 3: Documents */}
      <div className="rounded-2xl border border-[#e4dbcd] bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[#172b2a]">
            {dict.form.steps[2].title}
          </h4>
          <Button type="button" variant="ghost" size="sm" onClick={() => onEditStep(2)}>
            <Edit3 className="h-3.5 w-3.5" />
            {dict.form.edit}
          </Button>
        </div>
        {documents.length === 0 ? (
          <p className="text-xs text-[#92400e]">No documents attached yet.</p>
        ) : (
          <ul className="space-y-2">
            {documents.map((doc) => (
              <li key={doc.id} className="flex items-center gap-2 text-sm text-[#172b2a]">
                <FileText className="h-4 w-4 text-[#2d6a4f]" />
                <span className="font-medium">{doc.fileName}</span>
                <Badge tone="neutral" className="text-[10px]">
                  {Math.round(doc.confidence * 100)}% OCR
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Declarations */}
      <div className="space-y-3 rounded-2xl border border-[#c4e0cf] bg-[#f4fbf7] p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#22543d]">
          <ShieldCheck className="h-4.5 w-4.5" />
          <span>{dict.review.declarationTitle}</span>
        </div>

        <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#172b2a] cursor-pointer">
          <input
            type="checkbox"
            checked={declareAccurate}
            onChange={(e) => setDeclareAccurate(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-[#2d6a4f] accent-[#2d6a4f]"
          />
          <span>{dict.review.declarationText}</span>
        </label>

        <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#172b2a] cursor-pointer">
          <input
            type="checkbox"
            checked={ackSimulation}
            onChange={(e) => setAckSimulation(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-[#2d6a4f] accent-[#2d6a4f]"
          />
          <span>{dict.review.simAckText}</span>
        </label>
      </div>

      {blockingErrors.length > 0 && (
        <p className="rounded-xl border border-[#f5c2bc] bg-[#fdedeb] px-4 py-2.5 text-xs font-medium text-[#912018]">
          {dict.review.fixWarningsFirst}
        </p>
      )}

      <Button
        type="button"
        variant="success"
        size="lg"
        className="w-full"
        disabled={!canConfirm}
        onClick={onConfirm}
      >
        <CheckCircle2 className="h-5 w-5" />
        {dict.review.confirmButton}
      </Button>
    </div>
  );
}

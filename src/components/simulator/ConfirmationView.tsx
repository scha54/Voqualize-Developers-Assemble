"use client";

import Link from "next/link";
import { CheckCircle2, Download, FolderClock, Printer, RotateCcw, ShieldAlert } from "lucide-react";
import type { ApplicationRecord } from "@/lib/domain/residence-schema";
import { getDictionary, type LocaleCode } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRelativeDate } from "@/lib/utils";

interface ConfirmationViewProps {
  locale: LocaleCode;
  application: ApplicationRecord;
  onStartNew: () => void;
}

export function ConfirmationView({
  locale,
  application,
  onStartNew,
}: ConfirmationViewProps) {
  const dict = getDictionary(locale);

  function handleDownloadJson() {
    const payload = {
      simulationOnly: true,
      notice: "NOT AN OFFICIAL GOVERNMENT RECORD OR SUBMISSION.",
      referenceNumber: application.referenceNumber,
      completedAt: application.completedAt,
      service: "Residence / Domicile Certificate (Simulated Form RC-01)",
      formData: application.formData,
      documents: application.documents.map((d) => ({
        fileName: d.fileName,
        docType: d.docType,
        confidence: d.confidence,
        isSample: d.isSample,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${application.referenceNumber || "unwritten-receipt"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 rounded-3xl border border-[#c4e0cf] bg-gradient-to-b from-[#f4fbf7] to-white p-6 sm:p-8">
      <div className="flex flex-col items-center text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2d6a4f] text-white shadow-md">
          <CheckCircle2 className="h-9 w-9" />
        </span>
        <Badge tone="success" className="mt-4">
          {dict.confirmation.statusValue}
        </Badge>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#172b2a]">
          {dict.confirmation.title}
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-[#546967]">
          {dict.confirmation.subtitle}
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-[#e4dbcd] bg-white p-5 sm:grid-cols-2">
        <div>
          <p className="text-xs text-[#6b7f7d]">{dict.confirmation.refLabel}</p>
          <p className="mt-0.5 font-mono text-base font-bold text-[#172b2a]">
            {application.referenceNumber || "SIM-RC-DEMO"}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6b7f7d]">{dict.confirmation.submittedAtLabel}</p>
          <p className="mt-0.5 text-sm font-medium text-[#172b2a]">
            {formatRelativeDate(application.completedAt || application.updatedAt, locale)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6b7f7d]">Applicant</p>
          <p className="mt-0.5 text-sm font-medium text-[#172b2a]">
            {application.formData.fullName || "—"}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6b7f7d]">Location</p>
          <p className="mt-0.5 text-sm font-medium text-[#172b2a]">
            {[application.formData.district, application.formData.state, application.formData.pinCode]
              .filter(Boolean)
              .join(", ") || "—"}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-[#f6d99e] bg-[#fffaf0] p-4 text-xs leading-relaxed text-[#78350f]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#b45309]" />
        <span>{dict.confirmation.disclaimer}</span>
      </div>

      <div className="no-print flex flex-wrap gap-3">
        <Button type="button" onClick={handleDownloadJson}>
          <Download className="h-4 w-4" />
          {dict.confirmation.downloadReceipt}
        </Button>
        <Button type="button" variant="outline" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          {dict.confirmation.printReceipt}
        </Button>
        <Button type="button" variant="secondary" onClick={onStartNew}>
          <RotateCcw className="h-4 w-4" />
          {dict.confirmation.startAnother}
        </Button>
        <Button asChild variant="ghost">
          <Link href="/applications">
            <FolderClock className="h-4 w-4" />
            {dict.confirmation.viewAll}
          </Link>
        </Button>
      </div>
    </div>
  );
}

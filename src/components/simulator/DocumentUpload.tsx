"use client";

import { useRef, useState } from "react";
import {
  CheckCircle2,
  FileScan,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type {
  ResidenceFormData,
  UploadedDocumentRecord,
} from "@/lib/domain/residence-schema";
import {
  renderSampleDocumentDataUrl,
  SAMPLE_DOCUMENTS,
  type SampleDocumentDefinition,
} from "@/lib/domain/sample-docs";
import { getDictionary, type LocaleCode } from "@/lib/i18n";
import { extractFromImageFile, extractFromSampleDocument } from "@/lib/ocr/ocr-service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/controls";
import { cn, generateId } from "@/lib/utils";

interface DocumentUploadProps {
  locale: LocaleCode;
  documents: UploadedDocumentRecord[];
  onAddDocument: (doc: UploadedDocumentRecord) => void;
  onApplyExtracted: (docId: string, fields: Partial<ResidenceFormData>) => void;
  onRemoveDocument: (docId: string) => void;
}

export function DocumentUpload({
  locale,
  documents,
  onAddDocument,
  onApplyExtracted,
  onRemoveDocument,
}: DocumentUploadProps) {
  const dict = getDictionary(locale);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedType, setSelectedType] = useState<UploadedDocumentRecord["docType"]>("identity_card");
  const [isDragging, setIsDragging] = useState(false);
  const [extracting, setExtracting] = useState<{ label: string; progress: number } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function processFile(file: File) {
    setErrorMsg(null);
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please upload a PNG or JPG image for browser OCR, or click a sample document below.");
      return;
    }

    try {
      setExtracting({ label: dict.documents.extracting, progress: 0.1 });
      const previewDataUrl = await readAsDataUrl(file);
      const result = await extractFromImageFile(file, (update) => {
        setExtracting({ label: update.status, progress: update.progress });
      });

      const doc: UploadedDocumentRecord = {
        id: generateId("doc"),
        docType: selectedType,
        fileName: file.name,
        extractedText: result.rawText,
        extractedFields: result.extractedFields,
        confidence: result.confidence,
        appliedToForm: false,
        isSample: false,
        previewDataUrl,
        createdAt: new Date().toISOString(),
      };
      onAddDocument(doc);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `OCR failed: ${err.message}`
          : "Could not read text from that image. Try a clearer image or sample document.",
      );
    } finally {
      setExtracting(null);
    }
  }

  async function handleSampleClick(sample: SampleDocumentDefinition) {
    setErrorMsg(null);
    if (documents.some((d) => d.fileName === sample.fileName)) {
      return;
    }

    try {
      setExtracting({ label: dict.documents.extracting, progress: 0.2 });
      const result = await extractFromSampleDocument(sample, (u) => {
        setExtracting({ label: u.status, progress: u.progress });
      });
      const previewDataUrl = renderSampleDocumentDataUrl(sample);
      const doc: UploadedDocumentRecord = {
        id: generateId("doc"),
        docType: sample.docType,
        fileName: sample.fileName,
        extractedText: result.rawText,
        extractedFields: result.extractedFields,
        confidence: result.confidence,
        appliedToForm: false,
        isSample: true,
        previewDataUrl,
        createdAt: new Date().toISOString(),
      };
      onAddDocument(doc);
    } finally {
      setExtracting(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-[#172b2a]">{dict.documents.title}</h3>
        <p className="mt-1 text-sm text-[#546967]">{dict.documents.subtitle}</p>
      </div>

      {/* Document Type + Dropzone */}
      <div className="space-y-3">
        <label className="block text-xs font-medium text-[#3b504e]">
          Document category
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as UploadedDocumentRecord["docType"])}
            className="mt-1 block h-10 w-full rounded-xl border border-[#ddd2c1] bg-white px-3 text-sm text-[#172b2a] focus:border-[#c86432] focus:outline-none focus:ring-2 focus:ring-[#c86432]/25"
          >
            {dict.form.options.documentType.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) processFile(file);
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors",
            isDragging
              ? "border-[#c86432] bg-[#faece3]"
              : "border-[#d8cebd] bg-[#faf7f2] hover:border-[#c86432]/60",
          )}
        >
          <UploadCloud className="h-9 w-9 text-[#c86432]" />
          <p className="mt-2.5 text-sm font-medium text-[#172b2a]">
            {dict.documents.dropPrompt}
          </p>
          <p className="mt-1 text-xs text-[#6b7f7d]">PNG or JPG · Processed locally via Tesseract.js OCR</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processFile(file);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => fileInputRef.current?.click()}
            disabled={Boolean(extracting)}
          >
            {dict.documents.browseButton}
          </Button>
        </div>
      </div>

      {/* Progress / Error */}
      {extracting && (
        <div className="space-y-2 rounded-2xl border border-[#f0cdb9] bg-[#faece3] p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-[#9c461c]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{extracting.label}</span>
            <span className="ml-auto text-xs">{Math.round(extracting.progress * 100)}%</span>
          </div>
          <ProgressBar value={extracting.progress * 100} />
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-[#f5c2bc] bg-[#fdedeb] px-4 py-2.5 text-xs font-medium text-[#912018]">
          {errorMsg}
        </div>
      )}

      {/* 1-Click Sample Documents */}
      <div className="space-y-2.5">
        <div>
          <h4 className="text-sm font-semibold text-[#172b2a]">
            {dict.documents.sampleHeading}
          </h4>
          <p className="text-xs text-[#546967]">{dict.documents.sampleSubheading}</p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {SAMPLE_DOCUMENTS.map((sample) => {
            const added = documents.some((d) => d.fileName === sample.fileName);
            return (
              <button
                key={sample.id}
                type="button"
                disabled={added || Boolean(extracting)}
                onClick={() => handleSampleClick(sample)}
                className={cn(
                  "flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all cursor-pointer disabled:cursor-default disabled:opacity-65",
                  sample.highlightVariant === "mismatch"
                    ? "border-[#f6d99e] bg-[#fffaf0] hover:border-[#b45309]"
                    : sample.highlightVariant === "match"
                      ? "border-[#c4e0cf] bg-[#f4fbf7] hover:border-[#2d6a4f]"
                      : "border-[#e4dbcd] bg-white hover:border-[#c86432]",
                )}
              >
                <Badge
                  tone={
                    sample.highlightVariant === "mismatch"
                      ? "warning"
                      : sample.highlightVariant === "match"
                        ? "success"
                        : "accent"
                  }
                  className="mb-2 text-[10px]"
                >
                  {sample.badge}
                </Badge>
                <p className="text-xs font-semibold text-[#172b2a]">{sample.label}</p>
                <p className="mt-1 text-[11px] leading-snug text-[#546967]">
                  {sample.description}
                </p>
                <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#c86432]">
                  {added ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#2d6a4f]" />
                      <span className="text-[#2d6a4f]">Scanned</span>
                    </>
                  ) : (
                    <>
                      <FileScan className="h-3.5 w-3.5" />
                      Run OCR
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Uploaded Documents List */}
      <div className="space-y-3">
        {documents.length === 0 ? (
          <p className="rounded-xl border border-[#ece4d7] bg-[#faf7f2] px-4 py-4 text-center text-xs text-[#6b7f7d]">
            {dict.documents.noDocsYet}
          </p>
        ) : (
          documents.map((doc) => {
            const entries = Object.entries(doc.extractedFields).filter(
              ([, v]) => typeof v === "string" && v.length > 0,
            );
            return (
              <div
                key={doc.id}
                className="overflow-hidden rounded-2xl border border-[#e4dbcd] bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e9dd] bg-[#fcfaf6] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-[#c86432]" />
                    <span className="text-xs font-semibold text-[#172b2a]">{doc.fileName}</span>
                    <Badge tone="neutral" className="text-[10px]">
                      {dict.documents.ocrConfidence}: {Math.round(doc.confidence * 100)}%
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    {entries.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant={doc.appliedToForm ? "outline" : "success"}
                        disabled={doc.appliedToForm}
                        onClick={() => onApplyExtracted(doc.id, doc.extractedFields)}
                      >
                        {doc.appliedToForm ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {dict.documents.applied}
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5" />
                            {dict.documents.applyExtracted}
                          </>
                        )}
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-[#869795] hover:text-[#b42318]"
                      onClick={() => onRemoveDocument(doc.id)}
                      aria-label={dict.documents.remove}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="grid gap-4 p-4 md:grid-cols-[200px_1fr]">
                  {doc.previewDataUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={doc.previewDataUrl}
                      alt={doc.fileName}
                      className="h-32 w-full rounded-xl border border-[#ece4d7] bg-[#faf7f2] object-contain"
                    />
                  )}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#3b504e]">
                      {dict.documents.extractedTitle}
                    </p>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {entries.map(([key, val]) => (
                        <div
                          key={key}
                          className="rounded-lg bg-[#faf7f2] px-2.5 py-1.5 text-xs"
                        >
                          <span className="text-[#6b7f7d]">
                            {dict.form.fields[key]?.label ?? key}:{" "}
                          </span>
                          <span className="font-medium text-[#172b2a]">{String(val)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not preview file"));
    reader.readAsDataURL(file);
  });
}

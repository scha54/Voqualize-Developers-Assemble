import type { SampleDocumentDefinition } from "@/lib/domain/sample-docs";
import { parseDocumentText } from "./parser";
import type { OCRExtractionResult, OCRProgressUpdate } from "./types";

/**
 * Extracts text from an uploaded image using Tesseract.js in the browser.
 * Lazy-imports Tesseract so initial page loads stay fast and light.
 */
export async function extractFromImageFile(
  file: File,
  onProgress?: (update: OCRProgressUpdate) => void,
): Promise<OCRExtractionResult> {
  const startedAt = performance.now();
  onProgress?.({ status: "Loading OCR engine…", progress: 0.1 });

  const Tesseract = await import("tesseract.js");
  const result = await Tesseract.recognize(file, "eng", {
    logger: (m) => {
      if (typeof m.progress === "number") {
        onProgress?.({
          status: m.status || "Reading text…",
          progress: m.progress,
        });
      }
    },
  });

  const rawText = result.data.text || "";
  const confidence = Math.max(0, Math.min(1, (result.data.confidence || 0) / 100));
  const extractedFields = parseDocumentText(rawText);

  return {
    rawText,
    extractedFields,
    confidence,
    engine: "tesseract",
    durationMs: Math.round(performance.now() - startedAt),
  };
}

/**
 * Deterministic instant OCR path for built-in synthetic sample documents.
 * Still runs through the same `parseDocumentText` pipeline so extraction behavior is consistent.
 */
export async function extractFromSampleDocument(
  sample: SampleDocumentDefinition,
  onProgress?: (update: OCRProgressUpdate) => void,
): Promise<OCRExtractionResult> {
  const startedAt = performance.now();
  onProgress?.({ status: "Scanning document layout…", progress: 0.35 });
  await new Promise((r) => setTimeout(r, 380));
  onProgress?.({ status: "Extracting key fields…", progress: 0.78 });
  await new Promise((r) => setTimeout(r, 360));
  onProgress?.({ status: "Verifying consistency…", progress: 1 });

  const parsed = parseDocumentText(sample.rawText);

  return {
    rawText: sample.rawText,
    extractedFields: { ...parsed, ...sample.extractedFields },
    confidence: sample.confidence,
    engine: "sample-fixture",
    durationMs: Math.round(performance.now() - startedAt),
  };
}

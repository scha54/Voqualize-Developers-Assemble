import type { ResidenceFormData } from "@/lib/domain/residence-schema";

export interface OCRExtractionResult {
  rawText: string;
  extractedFields: Partial<ResidenceFormData>;
  confidence: number;
  engine: "tesseract" | "sample-fixture";
  durationMs: number;
}

export interface OCRProgressUpdate {
  status: string;
  progress: number;
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { parseDocumentText } from "@/lib/ocr/parser";

const parseSchema = z.object({
  rawText: z.string().min(1).max(20000),
});

/**
 * Server-side heuristic parser endpoint for OCR text (keeps extraction logic reusable
 * across web, server OCR providers like Amazon Textract / Google Vision, and mobile).
 */
export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const { rawText } = parseSchema.parse(json);
    const extractedFields = parseDocumentText(rawText);
    return NextResponse.json({
      extractedFields,
      fieldCount: Object.keys(extractedFields).length,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Invalid OCR parse request",
        detail: err instanceof Error ? err.message : "Bad payload",
      },
      { status: 400 },
    );
  }
}
